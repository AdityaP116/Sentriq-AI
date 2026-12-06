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
