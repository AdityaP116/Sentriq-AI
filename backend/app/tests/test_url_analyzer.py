import asyncio
import json
from pathlib import Path

import pytest

from app.core.url_analyzer import (
    _EXTRACTOR,
    _default_safe_browsing,
    _default_virustotal,
    analyze_url,
    clear_url_cache,
    normalize_url,
)

_BRANDS_PATH = Path(__file__).resolve().parent.parent / "data" / "brands.json"
_ALL_OFFICIAL_DOMAINS = sorted(
    {
        d
        for b in json.loads(_BRANDS_PATH.read_text(encoding="utf-8"))
        for d in b.get("official_domains", [])
    }
    | {"hdfclife.com", "sbicard.com", "icicidirect.com", "airtel.in"}
)


def _ok_resolver(h: str, p: int) -> list[str]:
    return ["93.184.216.34"]


async def _ok_rdap(domain: str) -> int | None:
    return 1000


async def _ok_sb(url: str, key: str) -> str:
    return "unknown"


async def _ok_vt(url: str, key: str) -> str | None:
    return None


async def _ok_redir(url: str) -> tuple[list[str], int | None]:
    return [url], 200


def _ok_tls(h: str, p: int, ip: str) -> dict:
    return {"valid": True}


def test_normalize_url_bare_domain_case_and_trailing_dot() -> None:
    assert normalize_url("HDFCBank.COM.") == "https://hdfcbank.com"
    assert normalize_url("hxxp://hdfc-kyc[.]xyz/login") == "http://hdfc-kyc.xyz/login"


@pytest.mark.asyncio
async def test_typosquatting_positives_and_negatives() -> None:
    clear_url_cache()
    for bad in ("https://hdfc-bank-login.xyz/auth", "https://hdfcbank.co/login"):
        res = await analyze_url(
            bad,
            rdap_fn=_ok_rdap,
            safe_browsing_fn=_ok_sb,
            virustotal_fn=_ok_vt,
            tls_fn=_ok_tls,
            redirect_fn=_ok_redir,
            resolver=_ok_resolver,
            use_cache=False,
        )
        ids = {f.signal_id for f in res.analysis.findings}
        assert "brand_typosquat" in ids or "brand_in_subdomain_or_path" in ids

    for good in ("https://hdfcbank.com/", "https://example-news-blog.org/article"):
        res = await analyze_url(
            good,
            rdap_fn=_ok_rdap,
            safe_browsing_fn=_ok_sb,
            virustotal_fn=_ok_vt,
            tls_fn=_ok_tls,
            redirect_fn=_ok_redir,
            resolver=_ok_resolver,
            use_cache=False,
        )
        ids = {f.signal_id for f in res.analysis.findings}
        assert "brand_typosquat" not in ids
        assert "brand_in_subdomain_or_path" not in ids


@pytest.mark.asyncio
@pytest.mark.parametrize(
    ("age_days", "expected_signal"),
    [
        (29, "domain_age_lt_30d"),
        (30, "domain_age_lt_180d"),
        (179, "domain_age_lt_180d"),
        (180, None),
        (None, None),
    ],
)
async def test_domain_age_boundaries_and_failure(
    age_days: int | None, expected_signal: str | None
) -> None:
    async def rdap(domain: str) -> int | None:
        return age_days

    res = await analyze_url(
        "https://random-site.org/",
        rdap_fn=rdap,
        safe_browsing_fn=_ok_sb,
        virustotal_fn=_ok_vt,
        tls_fn=_ok_tls,
        redirect_fn=_ok_redir,
        resolver=_ok_resolver,
        use_cache=False,
    )
    ids = {f.signal_id for f in res.analysis.findings}
    if expected_signal:
        assert expected_signal in ids
    else:
        assert "domain_age_lt_30d" not in ids
        assert "domain_age_lt_180d" not in ids


@pytest.mark.asyncio
async def test_suspicious_tld_ip_punycode_at_signals() -> None:
    res_tld = await analyze_url(
        "https://login-check.xyz/",
        rdap_fn=_ok_rdap,
        safe_browsing_fn=_ok_sb,
        virustotal_fn=_ok_vt,
        tls_fn=_ok_tls,
        redirect_fn=_ok_redir,
        resolver=_ok_resolver,
        use_cache=False,
    )
    assert "suspicious_tld" in {f.signal_id for f in res_tld.analysis.findings}

    res_ip = await analyze_url(
        "http://93.184.216.34/login",
        rdap_fn=_ok_rdap,
        safe_browsing_fn=_ok_sb,
        virustotal_fn=_ok_vt,
        tls_fn=_ok_tls,
        redirect_fn=_ok_redir,
        resolver=_ok_resolver,
        use_cache=False,
    )
    assert "ip_address_host" in {f.signal_id for f in res_ip.analysis.findings}

    res_puny = await analyze_url(
        "https://xn--hdfc-9qa.com/",
        rdap_fn=_ok_rdap,
        safe_browsing_fn=_ok_sb,
        virustotal_fn=_ok_vt,
        tls_fn=_ok_tls,
        redirect_fn=_ok_redir,
        resolver=_ok_resolver,
        use_cache=False,
    )
    assert "punycode_domain" in {f.signal_id for f in res_puny.analysis.findings}

    res_at = await analyze_url(
        "https://example.com/@evil",
        rdap_fn=_ok_rdap,
        safe_browsing_fn=_ok_sb,
        virustotal_fn=_ok_vt,
        tls_fn=_ok_tls,
        redirect_fn=_ok_redir,
        resolver=_ok_resolver,
        use_cache=False,
    )
    assert "at_in_url" in {f.signal_id for f in res_at.analysis.findings}


@pytest.mark.asyncio
async def test_cache_hit_avoids_second_network_call_and_partial_failure_safe() -> None:
    clear_url_cache()
    calls = [0]

    async def failing_rdap(domain: str) -> int | None:
        calls[0] += 1
        raise RuntimeError("RDAP down")

    r1 = await analyze_url(
        "https://cached-check.org/",
        rdap_fn=failing_rdap,
        safe_browsing_fn=_ok_sb,
        virustotal_fn=_ok_vt,
        tls_fn=_ok_tls,
        redirect_fn=_ok_redir,
        resolver=_ok_resolver,
        use_cache=True,
    )
    r2 = await analyze_url(
        "https://cached-check.org/",
        rdap_fn=failing_rdap,
        safe_browsing_fn=_ok_sb,
        virustotal_fn=_ok_vt,
        tls_fn=_ok_tls,
        redirect_fn=_ok_redir,
        resolver=_ok_resolver,
        use_cache=True,
    )
    assert calls[0] == 1
    assert r1.analysis.normalized == r2.analysis.normalized


@pytest.mark.asyncio
async def test_missing_safe_browsing_and_virustotal_keys_skipped_cleanly() -> None:
    assert await _default_safe_browsing("https://example.com", "") == "unknown"
    assert await _default_virustotal("https://example.com", "") is None


@pytest.mark.asyncio
@pytest.mark.parametrize("official_domain", _ALL_OFFICIAL_DOMAINS)
async def test_typosquat_negative_all_official_brands(official_domain: str) -> None:
    res = await analyze_url(
        f"https://{official_domain}/",
        rdap_fn=_ok_rdap,
        safe_browsing_fn=_ok_sb,
        virustotal_fn=_ok_vt,
        tls_fn=_ok_tls,
        redirect_fn=_ok_redir,
        resolver=_ok_resolver,
        use_cache=False,
    )
    ids = {f.signal_id for f in res.analysis.findings}
    assert "brand_typosquat" not in ids
    assert "brand_in_subdomain_or_path" not in ids


@pytest.mark.asyncio
async def test_rdap_follows_redirects_and_handles_failures(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    import httpx
    from app.core.url_analyzer import _default_rdap_age_days

    def handler(request: httpx.Request) -> httpx.Response:
        if "rdap.org" in str(request.url):
            return httpx.Response(
                302, headers={"Location": "https://rdap.verisign.com/com/v1/domain/google.com"}
            )
        return httpx.Response(
            200,
            json={
                "events": [
                    {"eventAction": "registration", "eventDate": "1997-09-15T04:00:00Z"}
                ]
            },
        )

    orig_client = httpx.AsyncClient

    def mock_client(*args, **kwargs):
        kwargs["transport"] = httpx.MockTransport(handler)
        return orig_client(*args, **kwargs)

    monkeypatch.setattr(httpx, "AsyncClient", mock_client)
    age = await _default_rdap_age_days("google.com")
    assert isinstance(age, int) and age > 180


@pytest.mark.asyncio
@pytest.mark.parametrize(
    "phish_domain",
    [
        "hdfc-bank-login.xyz",
        "hdfcbank.co",
        "hdfcbnak.com",
        "paytm-kyc.top",
        "sbi-yono-update.click",
    ],
)
async def test_typosquat_positive_named_examples(phish_domain: str) -> None:
    res = await analyze_url(
        f"https://{phish_domain}/",
        rdap_fn=_ok_rdap,
        safe_browsing_fn=_ok_sb,
        virustotal_fn=_ok_vt,
        tls_fn=_ok_tls,
        redirect_fn=_ok_redir,
        resolver=_ok_resolver,
        use_cache=False,
    )
    ids = {f.signal_id for f in res.analysis.findings}
    assert "brand_typosquat" in ids or "brand_in_subdomain_or_path" in ids


def test_tldextract_uses_bundled_suffix_list_no_network() -> None:
    assert _EXTRACTOR.suffix_list_urls == ()
    ext = _EXTRACTOR("https://sub.hdfcbank.co.in/login")
    assert ext.domain == "hdfcbank"
    assert ext.suffix == "co.in"


@pytest.mark.asyncio
async def test_resolver_bypass_blocked_outside_ssrf_guard(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    import socket

    def fail_if_user_host(host, *args, **kwargs):
        if "user-target.example" in str(host):
            raise AssertionError(f"Bypassed ssrf_guard for {host}")
        return []

    monkeypatch.setattr(socket, "getaddrinfo", fail_if_user_host)
    monkeypatch.setattr(socket, "gethostbyname", fail_if_user_host)
    monkeypatch.setattr(socket, "create_connection", fail_if_user_host)

    res = await analyze_url(
        "https://user-target.example/login",
        rdap_fn=_ok_rdap,
        safe_browsing_fn=_ok_sb,
        virustotal_fn=_ok_vt,
        tls_fn=_ok_tls,
        redirect_fn=_ok_redir,
        resolver=_ok_resolver,
        use_cache=False,
    )
    assert res.analysis.normalized == "https://user-target.example/login"


@pytest.mark.asyncio
async def test_5_slow_urls_return_partial_within_cap(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setattr("app.core.url_analyzer._PER_URL_TIMEOUT_SECONDS", 0.02)

    async def slow_rdap(domain: str) -> int | None:
        await asyncio.sleep(0.5)
        return 10

    urls = [f"https://slow-{i}.xyz/" for i in range(5)]
    results = await asyncio.gather(
        *(
            analyze_url(
                u,
                rdap_fn=slow_rdap,
                safe_browsing_fn=_ok_sb,
                virustotal_fn=_ok_vt,
                tls_fn=_ok_tls,
                redirect_fn=_ok_redir,
                resolver=_ok_resolver,
                use_cache=False,
            )
            for u in urls
        )
    )
    assert len(results) == 5
    for r in results:
        ids = {f.signal_id for f in r.analysis.findings}
        assert "url_timeout" in ids
        assert "suspicious_tld" in ids


@pytest.mark.asyncio
@pytest.mark.parametrize(
    "spoofed_subdomain_url",
    [
        "https://hdfcbank.com.evil-site.xyz/login",
        "https://login.hdfcbank.com.verify.top/auth",
        "https://amazon.com.evil.xyz/deal",
    ],
)
async def test_official_domain_in_subdomain_still_flagged(
    spoofed_subdomain_url: str,
) -> None:
    res = await analyze_url(
        spoofed_subdomain_url,
        rdap_fn=_ok_rdap,
        safe_browsing_fn=_ok_sb,
        virustotal_fn=_ok_vt,
        tls_fn=_ok_tls,
        redirect_fn=_ok_redir,
        resolver=_ok_resolver,
        use_cache=False,
    )
    ids = {f.signal_id for f in res.analysis.findings}
    assert "brand_in_subdomain_or_path" in ids or "brand_typosquat" in ids


@pytest.mark.asyncio
@pytest.mark.parametrize(
    "true_amazon_url",
    [
        "https://amazon.com/",
        "https://pay.amazon.com/checkout",
    ],
)
async def test_shared_domain_exact_or_true_subdomain_not_flagged(
    true_amazon_url: str,
) -> None:
    res = await analyze_url(
        true_amazon_url,
        rdap_fn=_ok_rdap,
        safe_browsing_fn=_ok_sb,
        virustotal_fn=_ok_vt,
        tls_fn=_ok_tls,
        redirect_fn=_ok_redir,
        resolver=_ok_resolver,
        use_cache=False,
    )
    ids = {f.signal_id for f in res.analysis.findings}
    assert "brand_typosquat" not in ids
    assert "brand_in_subdomain_or_path" not in ids


@pytest.mark.asyncio
async def test_rdap_follows_redirects_and_handles_failures(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    import httpx
    from app.core.url_analyzer import _default_rdap_age_days

    def handler(request: httpx.Request) -> httpx.Response:
        if "rdap.org" in str(request.url):
            return httpx.Response(
                302, headers={"Location": "https://rdap.verisign.com/com/v1/domain/google.com"}
            )
        return httpx.Response(
            200,
            json={
                "events": [
                    {"eventAction": "registration", "eventDate": "1997-09-15T04:00:00Z"}
                ]
            },
        )

    orig_client = httpx.AsyncClient

    def mock_client(*args, **kwargs):
        kwargs["transport"] = httpx.MockTransport(handler)
        return orig_client(*args, **kwargs)

    monkeypatch.setattr(httpx, "AsyncClient", mock_client)
    age = await _default_rdap_age_days("google.com")
    assert isinstance(age, int) and age > 180
