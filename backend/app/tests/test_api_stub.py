import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.models.schemas import AnalyzeResponse, HealthResponse

client = TestClient(app)


def test_health_endpoint() -> None:
    resp = client.get("/api/v1/health")
    assert resp.status_code == 200
    parsed = HealthResponse(**resp.json())
    assert parsed.status == "ok"
    assert "llm" in parsed.components


def test_analyze_end_to_end_degraded_when_llm_down(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    async def mock_llm_down(*args, **kwargs):
        return None, True

    monkeypatch.setattr("app.api.routes_analyze.analyze_with_llm", mock_llm_down)

    resp = client.post(
        "/api/v1/analyze",
        json={
            "input_type": "text",
            "content": "Your account will be blocked within 24 hours. Share OTP now.",
            "output_language": "en",
            "family_mode": False,
        },
    )
    assert resp.status_code == 200
    parsed = AnalyzeResponse(**resp.json())
    assert parsed.degraded is True
    assert parsed.verdict == "high_risk"
    assert parsed.risk_score >= 70
    assert len(parsed.red_flags) >= 2


def test_analyze_max_length_edge(monkeypatch: pytest.MonkeyPatch) -> None:
    async def mock_llm_down(*args, **kwargs):
        return None, True

    monkeypatch.setattr("app.api.routes_analyze.analyze_with_llm", mock_llm_down)
    resp = client.post(
        "/api/v1/analyze",
        json={"input_type": "text", "content": "a" * 5000},
    )
    assert resp.status_code == 200
    parsed = AnalyzeResponse(**resp.json())
    assert parsed.verdict == "likely_safe"


def test_analyze_empty_content_fails() -> None:
    resp = client.post(
        "/api/v1/analyze",
        json={"input_type": "text", "content": "   "},
    )
    assert resp.status_code == 422


def test_analyze_oversize_content_fails() -> None:
    resp = client.post(
        "/api/v1/analyze",
        json={"input_type": "text", "content": "a" * 5001},
    )
    assert resp.status_code == 422


def test_analyze_fake_kyc_with_new_domain_is_high_risk(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    from app.core.url_analyzer import UrlAnalysisResult
    from app.models.schemas import UrlAnalysis, UrlFinding, UrlParts

    async def mock_llm_down(*args, **kwargs):
        return None, True

    async def mock_url_new_domain(u: str, **kwargs):
        return UrlAnalysisResult(
            analysis=UrlAnalysis(
                original=u,
                normalized="http://hdfc-kyc.xyz/login",
                parts=UrlParts(subdomain="", domain="hdfc-kyc", tld="xyz"),
                findings=[
                    UrlFinding(
                        signal_id="domain_age_lt_30d",
                        part="domain",
                        value="3 days",
                        reason="Domain registered 3 days ago",
                        severity="high",
                    )
                ],
                reputation={"safe_browsing": "unknown", "virustotal": None},
            ),
            score=80.0,
            overrides=["new_domain_brand_sim"],
        )

    monkeypatch.setattr("app.api.routes_analyze.analyze_with_llm", mock_llm_down)
    monkeypatch.setattr("app.api.routes_analyze.analyze_url", mock_url_new_domain)

    resp = client.post(
        "/api/v1/analyze",
        json={
            "input_type": "text",
            "content": "Dear HDFC user, update KYC at hxxp://hdfc-kyc[.]xyz/login within 24 hours.",
        },
    )
    assert resp.status_code == 200
    parsed = AnalyzeResponse(**resp.json())
    assert parsed.verdict == "high_risk"
    assert len(parsed.urls) == 1
    assert parsed.urls[0].findings[0].signal_id == "domain_age_lt_30d"


def test_analyze_genuine_hdfc_link_not_high_risk(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    from app.core.url_analyzer import UrlAnalysisResult
    from app.models.schemas import UrlAnalysis, UrlParts

    async def mock_llm_down(*args, **kwargs):
        return None, True

    async def mock_url_safe(u: str, **kwargs):
        return UrlAnalysisResult(
            analysis=UrlAnalysis(
                original=u,
                normalized="https://hdfcbank.com",
                parts=UrlParts(subdomain="", domain="hdfcbank", tld="com"),
                findings=[],
                reputation={"safe_browsing": "unknown", "virustotal": None},
            ),
            score=0.0,
            overrides=[],
        )

    monkeypatch.setattr("app.api.routes_analyze.analyze_with_llm", mock_llm_down)
    monkeypatch.setattr("app.api.routes_analyze.analyze_url", mock_url_safe)

    resp = client.post(
        "/api/v1/analyze",
        json={
            "input_type": "url",
            "content": "hdfcbank.com",
        },
    )
    assert resp.status_code == 200
    parsed = AnalyzeResponse(**resp.json())
    assert parsed.verdict == "likely_safe"
    assert parsed.score_breakdown.rules is None


def test_verdict_labels_consistent_with_config() -> None:
    from app.config import VERDICT_LABELS
    from app.core.fusion import score_to_verdict

    for score in (0, 34, 35, 69, 70, 100):
        assert score_to_verdict(score) in VERDICT_LABELS


def test_no_hardcoded_verdict_strings_in_core_modules() -> None:
    from pathlib import Path

    core_dir = Path(__file__).resolve().parent.parent / "core"
    for fname in ("fusion.py", "response_builder.py", "actions.py"):
        src = (core_dir / fname).read_text(encoding="utf-8")
        for literal in ('"likely_safe"', '"suspicious"', '"high_risk"'):
            assert literal not in src, f"{literal} hard-coded in {fname}"


def test_analyze_deadline_skips_llm_and_keeps_partial_urls(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    import asyncio
    from app.core.rate_limiter import default_rate_limiter
    from app.core.url_analyzer import UrlAnalysisResult
    from app.models.schemas import UrlAnalysis, UrlParts

    default_rate_limiter.reset()
    ticks = [0.0]

    def fake_clock() -> float:
        return ticks[0]

    async def fake_analyze_url(u: str, **kwargs):
        if "slow" in u:
            await asyncio.sleep(1.0)
        return UrlAnalysisResult(
            analysis=UrlAnalysis(
                original=u,
                normalized=u,
                parts=UrlParts(domain="fast", tld="com"),
                findings=[],
                reputation={},
            ),
            score=10.0,
            overrides=[],
        )

    llm_called = [False]

    async def fake_llm(*args, **kwargs):
        llm_called[0] = True
        return None, True

    monkeypatch.setattr("app.api.routes_analyze._clock", fake_clock)
    monkeypatch.setattr("app.api.routes_analyze._OVERALL_URL_TIMEOUT_SECONDS", 0.05)
    monkeypatch.setattr("app.config.settings.analyze_deadline_seconds", 0.05)
    monkeypatch.setattr("app.config.settings.app_debug", True)
    monkeypatch.setattr("app.api.routes_analyze.analyze_url", fake_analyze_url)
    monkeypatch.setattr("app.api.routes_analyze.analyze_with_llm", fake_llm)

    # Advance fake clock after URL phase by wrapping asyncio.wait
    orig_wait = asyncio.wait

    async def wait_and_advance(tasks, timeout=None):
        res = await orig_wait(tasks, timeout=timeout)
        ticks[0] += 0.10  # exhaust the 0.05s deadline
        return res

    monkeypatch.setattr("app.api.routes_analyze.asyncio.wait", wait_and_advance)

    resp = client.post(
        "/api/v1/analyze",
        json={
            "input_type": "text",
            "content": "Check https://fast.com and https://slow.com",
        },
    )
    assert resp.status_code == 200
    parsed = AnalyzeResponse(**resp.json())
    assert parsed.degraded is True
    assert parsed.degraded_reason == "budget_exhausted"
    assert llm_called[0] is False
    assert len(parsed.urls) == 1
    assert parsed.urls[0].original == "https://fast.com"
