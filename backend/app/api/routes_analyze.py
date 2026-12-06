import json
from pathlib import Path

from fastapi import APIRouter

from app.config import settings
from app.core.extractor import extract_entities
from app.core.fusion import fuse
from app.core.input_handler import normalize_input
from app.core.llm_reasoner import analyze_with_llm
from app.core.response_builder import build_response
from app.core.rules import compute_rules_score, evaluate_rules
from app.core.span_validation import validate_llm_flags
from app.models.schemas import AnalyzeRequest, AnalyzeResponse, HealthResponse, RedFlag

router = APIRouter()

_SAMPLES_PATH = Path(__file__).resolve().parent.parent / "data" / "samples.json"


@router.get("/health", response_model=HealthResponse)
async def health() -> HealthResponse:
    """Health check endpoint."""
    llm_status = "up" if settings.gemini_api_key else "degraded_no_key"
    return HealthResponse(
        status="ok",
        components={"llm": llm_status, "ml": "not_loaded", "safe_browsing": "stub"},
    )


@router.get("/samples")
async def get_samples() -> list[dict]:
    """Return curated demo samples (SRS 6.5)."""
    if not _SAMPLES_PATH.exists():
        return []
    with _SAMPLES_PATH.open("r", encoding="utf-8") as f:
        return json.load(f)


@router.post("/analyze", response_model=AnalyzeResponse)
async def analyze(request: AnalyzeRequest) -> AnalyzeResponse:
    """Run normalize -> extract -> rules -> LLM -> fusion -> response pipeline."""
    norm = normalize_input(request.content)
    entities = extract_entities(norm.normalized)
    rule_hits = evaluate_rules(norm.normalized)

    rule_flags = [
        RedFlag(
            source="rule",
            text=norm.original[
                norm.map_span(h.span_start, h.span_end)[0] : norm.map_span(
                    h.span_start, h.span_end
                )[1]
            ],
            span=norm.map_span(h.span_start, h.span_end),
            reason=h.reason,
            tactic=h.tactic,
            severity="high" if h.weight >= 0.8 else "medium",
        )
        for h in rule_hits
    ]

    has_link = len(entities.urls) > 0
    rules_score = compute_rules_score(rule_hits, norm.normalized, has_link=has_link)

    active_overrides: list[str] = []
    if has_link and any(h.rule_id.endswith(":sensitive_data") for h in rule_hits):
        active_overrides.append("otp_plus_link")

    llm_result, degraded = await analyze_with_llm(
        normalized_text=norm.normalized,
        rule_hits=rule_hits,
        url_findings=[],
        output_language=request.output_language,
    )

    llm_flags = (
        validate_llm_flags(llm_result.red_flags, norm)
        if llm_result is not None
        else []
    )
    llm_score = float(llm_result.risk_score) if llm_result is not None else None

    fusion_result = fuse(
        components={
            "rules": rules_score,
            "url": None,
            "llm": llm_score,
            "ml": None,
        },
        active_overrides=active_overrides,
    )

    return build_response(
        fusion_result=fusion_result,
        rule_flags=rule_flags,
        llm_flags=llm_flags,
        llm_result=llm_result,
        degraded=degraded,
        rule_tactics=[h.tactic for h in rule_hits],
        output_language=request.output_language,
    )
