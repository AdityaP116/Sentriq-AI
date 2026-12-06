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


def test_analyze_stub_normal() -> None:
    resp = client.post(
        "/api/v1/analyze",
        json={
            "input_type": "text",
            "content": "Your HDFC account will be blocked in 24 hours. Click http://hdfc-kyc.xyz",
            "output_language": "en",
            "family_mode": False,
        },
    )
    assert resp.status_code == 200
    parsed = AnalyzeResponse(**resp.json())
    assert parsed.verdict == "high_risk"
    assert 0 <= parsed.risk_score <= 100
    assert parsed.disclaimer


def test_analyze_stub_max_length_edge() -> None:
    resp = client.post(
        "/api/v1/analyze",
        json={"input_type": "text", "content": "a" * 5000},
    )
    assert resp.status_code == 200


def test_analyze_stub_empty_content_fails() -> None:
    resp = client.post(
        "/api/v1/analyze",
        json={"input_type": "text", "content": "   "},
    )
    assert resp.status_code == 422


def test_analyze_stub_oversize_content_fails() -> None:
    resp = client.post(
        "/api/v1/analyze",
        json={"input_type": "text", "content": "a" * 5001},
    )
    assert resp.status_code == 422
