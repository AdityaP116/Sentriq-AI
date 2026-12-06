import uuid

from app.config import VERDICT_SAFE
from app.core.actions import get_guidance
from app.core.fusion import FusionResult
from app.models.schemas import (
    AnalyzeResponse,
    LLMResult,
    RedFlag,
    ScamType,
    Tactic,
    UrlAnalysis,
)

_SEVERITY_RANK = {"high": 3, "medium": 2, "low": 1}


def _spans_overlap(a: tuple[int, int], b: tuple[int, int]) -> bool:
    return a[0] < b[1] and b[0] < a[1]


def merge_and_sort_flags(flags: list[RedFlag]) -> list[RedFlag]:
    """De-duplicate overlapping spans (keeping higher severity) and sort by severity."""
    # Sort highest severity first, then earlier span start
    ordered = sorted(
        flags,
        key=lambda f: (-_SEVERITY_RANK[f.severity], f.span[0], -(f.span[1] - f.span[0])),
    )
    kept: list[RedFlag] = []
    for flag in ordered:
        if any(_spans_overlap(flag.span, existing.span) for existing in kept):
            continue
        kept.append(flag)
    return kept


def build_response(
    *,
    fusion_result: FusionResult,
    rule_flags: list[RedFlag],
    llm_flags: list[RedFlag],
    llm_result: LLMResult | None,
    degraded: bool,
    rule_tactics: list[Tactic],
    urls: list[UrlAnalysis] | None = None,
    degraded_reason: str | None = None,
    output_language: str = "en",
) -> AnalyzeResponse:
    """Assemble the final AnalyzeResponse (FR-EG-1)."""
    merged_flags = merge_and_sort_flags(rule_flags + llm_flags)

    if llm_result is not None:
        scam_type: ScamType = llm_result.scam_type
        summary = llm_result.summary
        tactics = list(dict.fromkeys(rule_tactics + llm_result.tactics))
        llm_actions = llm_result.recommended_actions
        llm_legit = llm_result.legit_version
    else:
        scam_type = (
            "unknown_suspicious"
            if fusion_result.verdict != VERDICT_SAFE
            else "safe"
        )
        summary = (
            "Potential scam indicators detected by rule analysis (LLM unavailable)."
            if fusion_result.verdict != VERDICT_SAFE
            else "No major scam indicators detected."
        )
        tactics = list(dict.fromkeys(rule_tactics))
        llm_actions = None
        llm_legit = None

    actions, legit_version, tip = get_guidance(
        scam_type=scam_type,
        verdict=fusion_result.verdict,
        output_language=output_language,
        llm_actions=llm_actions,
        llm_legit_version=llm_legit,
    )

    return AnalyzeResponse(
        analysis_id=str(uuid.uuid4()),
        degraded=degraded,
        degraded_reason=degraded_reason,
        input_language="en",
        risk_score=fusion_result.final_score,
        verdict=fusion_result.verdict,
        confidence=fusion_result.confidence,
        scam_type=scam_type,
        summary=summary,
        tactics=tactics,
        red_flags=merged_flags,
        urls=urls or [],
        score_breakdown=fusion_result.breakdown,
        recommended_actions=actions,
        legit_version=legit_version,
        tip=tip,
    )
