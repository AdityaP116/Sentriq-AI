from app.core.actions import MANDATORY_HIGH_RISK_ACTIONS
from app.core.fusion import fuse
from app.core.response_builder import build_response, merge_and_sort_flags
from app.models.schemas import RedFlag


def test_overlapping_spans_keep_higher_severity() -> None:
    low_flag = RedFlag(
        source="rule",
        text="account will be",
        span=(5, 20),
        reason="Low",
        severity="low",
    )
    high_flag = RedFlag(
        source="llm",
        text="account will be blocked",
        span=(5, 28),
        reason="High",
        severity="high",
    )
    merged = merge_and_sort_flags([low_flag, high_flag])
    assert len(merged) == 1
    assert merged[0].severity == "high"
    assert merged[0].reason == "High"


def test_high_risk_response_includes_mandatory_fr_eg_5_actions() -> None:
    fusion_res = fuse({"rules": 90.0, "llm": 90.0})
    resp = build_response(
        fusion_result=fusion_res,
        rule_flags=[],
        llm_flags=[],
        llm_result=None,
        degraded=True,
        rule_tactics=["fear"],
    )
    assert resp.verdict == "high_risk"
    for action in MANDATORY_HIGH_RISK_ACTIONS:
        assert action in resp.recommended_actions
