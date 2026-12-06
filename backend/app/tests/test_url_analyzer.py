import pytest

from app.core.url_analyzer import (
    _default_safe_browsing,
    _default_virustotal,
    analyze_url,
    clear_url_cache,
    normalize_url,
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
