import pytest

from app.core.fusion import fuse, score_to_verdict


def test_fusion_weights_and_renormalisation() -> None:
    # Only rules (80) and llm (90) active -> weights 0.30 and 0.30 -> equal average 85
    res = fuse({"rules": 80.0, "url": None, "llm": 90.0, "ml": None})
    assert res.final_score == 85
    assert res.verdict == "high_risk"
    assert res.breakdown.rules == 80.0
    assert res.breakdown.llm == 90.0
    assert res.breakdown.url is None


@pytest.mark.parametrize(
    ("override_key", "expected_min"),
    [
        ("safe_browsing_match", 90),
        ("otp_plus_link", 75),
        ("new_domain_brand_sim", 80),
    ],
)
def test_fusion_hard_overrides(override_key: str, expected_min: int) -> None:
    res = fuse({"rules": 10.0, "llm": 10.0}, active_overrides=[override_key])
    assert res.final_score >= expected_min
    assert res.verdict == "high_risk"
    assert override_key in res.breakdown.overrides


def test_verdict_band_boundaries() -> None:
    assert score_to_verdict(0) == "likely_safe"
    assert score_to_verdict(34) == "likely_safe"
    assert score_to_verdict(35) == "suspicious"
    assert score_to_verdict(69) == "suspicious"
    assert score_to_verdict(70) == "high_risk"
    assert score_to_verdict(100) == "high_risk"


def test_confidence_range() -> None:
    agree = fuse({"rules": 80.0, "llm": 82.0})
    assert 0.3 <= agree.confidence <= 0.99
    disagree = fuse({"rules": 0.0, "llm": 100.0})
    assert 0.3 <= disagree.confidence <= 0.99
    assert agree.confidence > disagree.confidence
