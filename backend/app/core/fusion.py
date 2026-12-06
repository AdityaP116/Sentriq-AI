from dataclasses import dataclass

from app.config import (
    VERDICT_HIGH_RISK,
    VERDICT_SAFE,
    VERDICT_SUSPICIOUS,
    settings,
)
from app.models.schemas import ScoreBreakdown, Verdict

# Data-driven hard overrides (FR-SF-3)
HARD_OVERRIDES: dict[str, int] = {
    "safe_browsing_match": 90,
    "otp_plus_link": 75,
    "new_domain_brand_sim": 80,
}


@dataclass
class FusionResult:
    final_score: int
    verdict: Verdict
    confidence: float
    breakdown: ScoreBreakdown


def score_to_verdict(score: int) -> Verdict:
    """Map 0-100 risk score to verdict band (FR-SF-4)."""
    if score >= 70:
        return VERDICT_HIGH_RISK  # type: ignore[return-value]
    if score >= 35:
        return VERDICT_SUSPICIOUS  # type: ignore[return-value]
    return VERDICT_SAFE  # type: ignore[return-value]


def compute_confidence(active_scores: list[float]) -> float:
    """Compute agreement across active components, clipped to [0.3, 0.99] (FR-SF-5)."""
    if len(active_scores) <= 1:
        return 0.60
    mean = sum(active_scores) / len(active_scores)
    variance = sum((s - mean) ** 2 for s in active_scores) / len(active_scores)
    # Max possible variance on [0, 100] is 2500 (half at 0, half at 100)
    norm_var = min(1.0, variance / 2500.0)
    return round(max(0.30, min(0.99, 1.0 - norm_var)), 2)


def fuse(
    components: dict[str, float | None],
    weights: dict[str, float] | None = None,
    active_overrides: list[str] | None = None,
) -> FusionResult:
    """Weighted score fusion with missing-component renormalisation and overrides."""
    w = weights if weights is not None else settings.fusion_weights
    active = {k: v for k, v in components.items() if v is not None and k in w}

    if active:
        total_w = sum(w[k] for k in active)
        base = sum(w[k] * v for k, v in active.items()) / total_w if total_w > 0 else 0.0
    else:
        base = 0.0

    applied_overrides = [o for o in (active_overrides or []) if o in HARD_OVERRIDES]
    override_floors = [float(HARD_OVERRIDES[o]) for o in applied_overrides]

    final_score = round(max([base] + override_floors))
    final_score = max(0, min(100, final_score))
    verdict = score_to_verdict(final_score)
    confidence = compute_confidence(list(active.values()))

    breakdown = ScoreBreakdown(
        rules=components.get("rules"),
        url=components.get("url"),
        llm=components.get("llm"),
        ml=components.get("ml"),
        overrides=applied_overrides,
    )
    return FusionResult(
        final_score=final_score,
        verdict=verdict,
        confidence=confidence,
        breakdown=breakdown,
    )
