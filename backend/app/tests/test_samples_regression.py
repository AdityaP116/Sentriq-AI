import json
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.core.llm_reasoner import CircuitBreaker, analyze_with_llm
from app.main import app
from app.models.schemas import AnalyzeResponse, LLMResult

client = TestClient(app)
_SAMPLES_PATH = Path(__file__).resolve().parent.parent / "data" / "samples.json"
_SAMPLES = json.loads(_SAMPLES_PATH.read_text(encoding="utf-8"))


def test_get_samples_returns_6_items() -> None:
    resp = client.get("/api/v1/samples")
    assert resp.status_code == 200
    data = resp.json()
    assert len(data) == 6


@pytest.mark.parametrize("sample", _SAMPLES, ids=[s["id"] for s in _SAMPLES])
def test_demo_samples_mocked_llm_and_degraded_rules_only(
    sample: dict,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    expected_score = 10 if sample["expected_verdict"] == "likely_safe" else 90

    async def mock_llm_ok(*args, **kwargs):
        return (
            LLMResult(
                risk_score=expected_score,
                scam_type=sample["expected_scam_type"],
                tactics=[],
                red_flags=[],
                summary="Mocked summary",
                legit_version="Mocked legit version",
                recommended_actions=["Verify officially"],
                confidence=0.9,
            ),
            False,
        )

    monkeypatch.setattr("app.api.routes_analyze.analyze_with_llm", mock_llm_ok)
    resp = client.post(
        "/api/v1/analyze",
        json={"input_type": "text", "content": sample["text"]},
    )
    assert resp.status_code == 200
    parsed = AnalyzeResponse(**resp.json())
    assert parsed.verdict == sample["expected_verdict"]
    assert parsed.scam_type == sample["expected_scam_type"]

    # Rules-only degraded mode check
    async def mock_llm_down(*args, **kwargs):
        return None, True

    monkeypatch.setattr("app.api.routes_analyze.analyze_with_llm", mock_llm_down)
    deg_resp = client.post(
        "/api/v1/analyze",
        json={"input_type": "text", "content": sample["text"]},
    )
    assert deg_resp.status_code == 200
    deg_parsed = AnalyzeResponse(**deg_resp.json())
    assert deg_parsed.degraded is True
    if sample["expected_verdict"] == "likely_safe":
        assert deg_parsed.verdict == "likely_safe"
    else:
        assert deg_parsed.verdict in ("suspicious", "high_risk")


def test_genuine_bank_and_otp_messages_are_likely_safe(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    async def mock_llm_down(*args, **kwargs):
        return None, True

    monkeypatch.setattr("app.api.routes_analyze.analyze_with_llm", mock_llm_down)

    bank_msg = "Rs. 1,250.00 debited from A/C XX4321. Avl Bal: Rs. 18,420.50."
    otp_msg = "482910 is your OTP for login. Do not share it with anyone."

    for msg in (bank_msg, otp_msg):
        resp = client.post("/api/v1/analyze", json={"input_type": "text", "content": msg})
        assert resp.status_code == 200
        assert AnalyzeResponse(**resp.json()).verdict == "likely_safe"


@pytest.mark.asyncio
async def test_schema_breaking_llm_json_triggers_degraded() -> None:
    def bad_schema_call(prompt: str, model: str, key: str) -> str:
        return json.dumps(
            {
                "risk_score": 150,  # out of 0-100 range
                "scam_type": "not_in_taxonomy",
                "tactics": [],
                "red_flags": [],
                "summary": "x",
                "legit_version": "y",
                "recommended_actions": [],
                "confidence": 0.9,
            }
        )

    res, degraded = await analyze_with_llm(
        normalized_text="Test",
        rule_hits=[],
        api_key="fake-key",
        breaker=CircuitBreaker(),
        call_fn=bad_schema_call,
    )
    assert res is None
    assert degraded is True
