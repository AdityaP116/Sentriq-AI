import asyncio
import ipaddress
import json
import logging
import re
from dataclasses import dataclass
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Awaitable, Callable
from urllib.parse import urlparse

import httpx
import tldextract
from cachetools import TTLCache
from rapidfuzz.distance import JaroWinkler

from app.config import settings
from app.core.ssrf_guard import (
    SSRFError,
    safe_head_with_redirects,
    safe_tls_check,
    validate_and_pin,
)
from app.models.schemas import UrlAnalysis, UrlFinding, UrlParts

_DATA_DIR = Path(__file__).resolve().parent.parent / "data"
_BRANDS_PATH = _DATA_DIR / "brands.json"
_TLDS_PATH = _DATA_DIR / "suspicious_tlds.json"

_PER_URL_TIMEOUT_SECONDS = 8.0
_URL_CACHE: TTLCache[str, "UrlAnalysisResult"] = TTLCache(maxsize=1024, ttl=86400)

_EXTRACTOR = tldextract.TLDExtract(suffix_list_urls=())


@dataclass
class UrlAnalysisResult:
    analysis: UrlAnalysis
    score: float
    overrides: list[str]


def clear_url_cache() -> None:
    _URL_CACHE.clear()


def _load_json(path: Path) -> list:
    if not path.exists():
        return []
    with path.open("r", encoding="utf-8") as f:
        return json.load(f)


def normalize_url(raw_url: str) -> str:
    """De-obfuscate, add default https:// for bare domains, lowercase host, strip trailing dot."""
    u = raw_url.strip()
    u = re.sub(r"^hxxps://", "https://", u, flags=re.IGNORECASE)
    u = re.sub(r"^hxxp://", "http://", u, flags=re.IGNORECASE)
    u = re.sub(r"\[\.\]|\(dot\)|\[dot\]", ".", u, flags=re.IGNORECASE)
    if not re.match(r"^[a-zA-Z][a-zA-Z0-9+.-]*://", u):
        u = f"https://{u}"
    parsed = urlparse(u)
    host = (parsed.hostname or "").lower().rstrip(".")
    port_part = f":{parsed.port}" if parsed.port else ""
    path = parsed.path or ""
    query = f"?{parsed.query}" if parsed.query else ""
    return f"{parsed.scheme.lower()}://{host}{port_part}{path}{query}"


def _homoglyph_normalize(token: str) -> str:
    s = token.lower().replace("-", "")
    s = s.replace("0", "o").replace("1", "l").replace("rn", "m").replace("vv", "w")
    return s


def _check_static_heuristics(
    norm_url: str,
    parts: UrlParts,
    brands: list[dict],
    suspicious_tlds: set[str],
) -> tuple[list[UrlFinding], bool]:
    """Run local lexical/typosquatting checks. Returns (findings, has_brand_sim)."""
    findings: list[UrlFinding] = []
    has_brand_sim = False
    parsed = urlparse(norm_url)
    host = (parsed.hostname or "").lower().rstrip(".")
    registered_domain = f"{parts.domain}.{parts.tld}" if parts.tld else parts.domain

    # IP-address host
    try:
        ipaddress.ip_address(host.strip("[]"))
        findings.append(
            UrlFinding(
                signal_id="ip_address_host",
                part="domain",
                value=host,
                reason="URL uses a raw IP address instead of a domain name",
                severity="high",
            )
        )
    except ValueError:
        pass

    # Suspicious TLD
    if parts.tld.lower() in suspicious_tlds:
        findings.append(
            UrlFinding(
                signal_id="suspicious_tld",
                part="tld",
                value=parts.tld,
                reason=f"TLD .{parts.tld} is frequently abused in phishing",
                severity="medium",
            )
        )

    # @ in URL
    if "@" in norm_url:
        findings.append(
            UrlFinding(
                signal_id="at_in_url",
                part="path",
                value="@",
                reason="URL contains '@' which can obscure the real destination",
                severity="high",
            )
        )

    # Punycode
    if "xn--" in host:
        findings.append(
            UrlFinding(
                signal_id="punycode_domain",
                part="domain",
                value=host,
                reason="Domain uses punycode (internationalized characters)",
                severity="medium",
            )
        )

    # Very long URL
    if len(norm_url) > 100:
        findings.append(
            UrlFinding(
                signal_id="long_url",
                part="path",
                value=f"{len(norm_url)} chars",
                reason="Unusually long URL",
                severity="low",
            )
        )

    # Excess hyphens or digits in domain
    if parts.domain.count("-") >= 3 or sum(c.isdigit() for c in parts.domain) >= 5:
        findings.append(
            UrlFinding(
                signal_id="excess_hyphens_or_digits",
                part="domain",
                value=parts.domain,
                reason="Domain contains excessive hyphens or digits",
                severity="medium",
            )
        )

    # Typosquatting & brand-in-subdomain/path
    all_official_domains = {
        d.lower()
        for b in brands
        for d in b.get("official_domains", [])
    }
    if registered_domain.lower() in all_official_domains or host in all_official_domains:
        return findings, has_brand_sim

    domain_tokens = [t for t in re.split(r"[-.]", parts.domain) if t]
    domain_tokens.append(parts.domain)
    sub_and_path = f"{parts.subdomain} {parsed.path}".lower()

    for brand in brands:
        official = {d.lower() for d in brand.get("official_domains", [])}
        if registered_domain.lower() in official or host in official:
            continue

        brand_name = brand.get("brand", "")
        aliases = brand.get("aliases", [])
        matched_typo = False
        for alias in aliases:
            norm_alias = _homoglyph_normalize(alias)
            if len(norm_alias) < 3:
                continue
            for tok in domain_tokens:
                sim = JaroWinkler.similarity(_homoglyph_normalize(tok), norm_alias)
                if sim >= 0.80:
                    has_brand_sim = True
                    matched_typo = True
                    findings.append(
                        UrlFinding(
                            signal_id="brand_typosquat",
                            part="domain",
                            value=parts.domain,
                            reason=f"Domain closely resembles {brand_name}",
                            severity="high",
                        )
                    )
                    break
            if matched_typo:
                break

        if not matched_typo:
            for alias in aliases:
                if len(alias) >= 3 and re.search(rf"\b{re.escape(alias.lower())}\b", sub_and_path):
                    has_brand_sim = True
                    part_name = "subdomain" if alias.lower() in parts.subdomain.lower() else "path"
                    findings.append(
                        UrlFinding(
                            signal_id="brand_in_subdomain_or_path",
                            part=part_name,
                            value=alias,
                            reason=f"Imitates {brand_name} in {part_name} on an unofficial domain",
                            severity="high",
                        )
                    )
                    break

    return findings, has_brand_sim


async def _default_rdap_age_days(registered_domain: str) -> int | None:
    """Query RDAP for domain registration age in days; return None on failure."""
    if not registered_domain or "." not in registered_domain:
        return None
    base = settings.rdap_base_url.rstrip("/")
    try:
        async with httpx.AsyncClient(timeout=6.0, follow_redirects=True) as client:
            resp = await client.get(f"{base}/{registered_domain}")
            if resp.status_code != 200:
                logging.warning("RDAP lookup for %s returned HTTP %s", registered_domain, resp.status_code)
                return None
            data = resp.json()
            for ev in data.get("events", []):
                if ev.get("eventAction") == "registration" and ev.get("eventDate"):
                    dt = datetime.fromisoformat(ev["eventDate"].replace("Z", "+00:00"))
                    return max(0, (datetime.now(timezone.utc) - dt).days)
    except Exception as exc:
        logging.warning("RDAP lookup failed for %s: %s", registered_domain, exc)
        return None
    return None


async def _default_safe_browsing(url: str, api_key: str) -> str:
    """Return 'malicious' or 'unknown'. Skipped if api_key is empty."""
    if not api_key:
        return "unknown"
    try:
        endpoint = f"https://safebrowsing.googleapis.com/v4/threatMatches:find?key={api_key}"
        payload = {
            "client": {"clientId": "scam-shield", "clientVersion": "1.0"},
            "threatInfo": {
                "threatTypes": ["MALWARE", "SOCIAL_ENGINEERING", "UNWANTED_SOFTWARE"],
                "platformTypes": ["ANY_PLATFORM"],
                "threatEntryTypes": ["URL"],
                "threatEntries": [{"url": url}],
            },
        }
        async with httpx.AsyncClient(timeout=3.0) as client:
            resp = await client.post(endpoint, json=payload)
            if resp.status_code == 200 and resp.json().get("matches"):
                return "malicious"
    except Exception:
        pass
    return "unknown"


async def _default_virustotal(url: str, api_key: str) -> str | None:
    """Optional VirusTotal check; returns None when key is missing or on error."""
    if not api_key:
        return None
    return None


def _compute_url_score(findings: list[UrlFinding]) -> float:
    if not findings:
        return 0.0
    weights = {"high": 40.0, "medium": 20.0, "low": 10.0}
    raw = sum(weights.get(f.severity, 10.0) for f in findings)
    return round(min(100.0, raw), 2)


async def analyze_url(
    raw_url: str,
    *,
    rdap_fn: Callable[[str], Awaitable[int | None]] | None = None,
    safe_browsing_fn: Callable[[str, str], Awaitable[str]] | None = None,
    virustotal_fn: Callable[[str, str], Awaitable[str | None]] | None = None,
    tls_fn: Callable[[str, int, str], dict[str, Any]] | None = None,
    redirect_fn: Callable[[str], Awaitable[tuple[list[str], int | None]]] | None = None,
    resolver: Callable[[str, int], list[str]] | None = None,
    use_cache: bool = True,
) -> UrlAnalysisResult:
    """Analyze a single URL concurrently with SSRF protection, caching, and 8 s cap."""
    norm_url = normalize_url(raw_url)
    if use_cache and norm_url in _URL_CACHE:
        return _URL_CACHE[norm_url]

    ext = _EXTRACTOR(norm_url)
    parts = UrlParts(subdomain=ext.subdomain, domain=ext.domain, tld=ext.suffix)
    registered_domain = f"{ext.domain}.{ext.suffix}" if ext.suffix else ext.domain

    brands = _load_json(_BRANDS_PATH)
    suspicious_tlds = {t.lower() for t in _load_json(_TLDS_PATH)}

    findings, has_brand_sim = _check_static_heuristics(
        norm_url, parts, brands, suspicious_tlds
    )
    overrides: list[str] = []
    reputation: dict[str, str | None] = {"safe_browsing": "unknown", "virustotal": None}

    async def _run_network_checks() -> None:
        nonlocal findings
        rdap_caller = rdap_fn or _default_rdap_age_days
        sb_caller = safe_browsing_fn or _default_safe_browsing
        vt_caller = virustotal_fn or _default_virustotal
        redir_caller = redirect_fn or (
            lambda u: safe_head_with_redirects(u, resolver=resolver)
        )

        # Validate & pin once for TLS
        pinned_target = None
        try:
            pinned_target = validate_and_pin(norm_url, resolver=resolver)
        except SSRFError as exc:
            findings.append(
                UrlFinding(
                    signal_id="ssrf_blocked",
                    part="domain",
                    value=parts.domain or norm_url,
                    reason=str(exc),
                    severity="high",
                )
            )

        async def _tls_task() -> None:
            if pinned_target is None or pinned_target.scheme != "https":
                return
            caller = tls_fn or safe_tls_check
            await asyncio.to_thread(
                caller, pinned_target.hostname, pinned_target.port, pinned_target.pinned_ip
            )

        results = await asyncio.gather(
            rdap_caller(registered_domain),
            sb_caller(norm_url, settings.google_safe_browsing_key),
            vt_caller(norm_url, settings.virustotal_key),
            redir_caller(norm_url) if pinned_target is not None else asyncio.sleep(0),
            _tls_task(),
            return_exceptions=True,
        )

        age_days = results[0] if not isinstance(results[0], Exception) else None
        if isinstance(age_days, int):
            if age_days < 30:
                findings.append(
                    UrlFinding(
                        signal_id="domain_age_lt_30d",
                        part="domain",
                        value=f"{age_days} days",
                        reason=f"Domain registered {age_days} days ago",
                        severity="high",
                    )
                )
                if age_days < 7 and has_brand_sim:
                    overrides.append("new_domain_brand_sim")
            elif age_days < 180:
                findings.append(
                    UrlFinding(
                        signal_id="domain_age_lt_180d",
                        part="domain",
                        value=f"{age_days} days",
                        reason=f"Domain registered {age_days} days ago",
                        severity="medium",
                    )
                )

        sb_res = results[1] if not isinstance(results[1], Exception) else "unknown"
        reputation["safe_browsing"] = str(sb_res)
        if sb_res == "malicious":
            overrides.append("safe_browsing_match")
            findings.append(
                UrlFinding(
                    signal_id="safe_browsing_match",
                    part="domain",
                    value=registered_domain,
                    reason="Flagged by Google Safe Browsing",
                    severity="high",
                )
            )

        vt_res = results[2] if not isinstance(results[2], Exception) else None
        reputation["virustotal"] = vt_res

    try:
        await asyncio.wait_for(_run_network_checks(), timeout=_PER_URL_TIMEOUT_SECONDS)
    except asyncio.TimeoutError:
        findings.append(
            UrlFinding(
                signal_id="url_timeout",
                part="domain",
                value=registered_domain or norm_url,
                reason="URL check timed out; partial findings returned",
                severity="low",
            )
        )

    score = _compute_url_score(findings)
    analysis = UrlAnalysis(
        original=raw_url,
        normalized=norm_url,
        parts=parts,
        findings=findings,
        reputation=reputation,
    )
    result = UrlAnalysisResult(
        analysis=analysis,
        score=score,
        overrides=list(dict.fromkeys(overrides)),
    )
    if use_cache:
        _URL_CACHE[norm_url] = result
    return result
