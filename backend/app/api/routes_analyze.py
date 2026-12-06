import asyncio
import json
import time
from pathlib import Path
from typing import Callable

from fastapi import APIRouter

from app.config import settings
from app.core.extractor import extract_entities
from app.core.fusion import fuse
from app.core.input_handler import normalize_input
from app.core.llm_reasoner import analyze_with_llm, get_last_degraded_reason
from app.core.response_builder import build_response
from app.core.rules import compute_rules_score, evaluate_rules
from app.core.span_validation import validate_llm_flags
from app.core.url_analyzer import UrlAnalysisResult, analyze_url
from app.models.schemas import AnalyzeRequest, AnalyzeResponse, HealthResponse, RedFlag

router = APIRouter()

_SAMPLES_PATH = Path(__file__).resolve().parent.parent / "data" / "samples.json"
_MAX_URLS_PER_REQUEST = 5
_OVERALL_URL_TIMEOUT_SECONDS = 12.0
_LLM_CAP_SECONDS = 12.0
_clock: Callable[[], float] = time.monotonic


@router.get("/health", response_model=HealthResponse)
async def health() -> HealthResponse:
    """Health check endpoint (readiness & configuration status without live external probes)."""
    if not settings.gemini_api_key.strip():
        llm_status = "degraded_no_key"
    elif get_last_degraded_reason():
        llm_status = "degraded"
    else:
        llm_status = "configured"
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
    """Run normalize -> extract -> rules + url_analyzer -> LLM -> fusion -> response."""
    deadline = _clock() + settings.analyze_deadline_seconds
    norm = normalize_input(request.content)

    if request.input_type == "url":
        target_urls = [norm.normalized]
        rule_hits = []
        rule_flags: list[RedFlag] = []
        rules_score: float | None = None
        has_link = True
    else:
        entities = extract_entities(norm.normalized)
        target_urls = entities.urls[:_MAX_URLS_PER_REQUEST]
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
        has_link = len(target_urls) > 0
        rules_score = compute_rules_score(rule_hits, norm.normalized, has_link=has_link)

    url_results: list[UrlAnalysisResult] = []
    if target_urls:
        url_budget = max(0.0, min(_OVERALL_URL_TIMEOUT_SECONDS, deadline - _clock()))
        if url_budget > 0:
            tasks = [asyncio.create_task(analyze_url(u)) for u in target_urls]
            done, pending = await asyncio.wait(tasks, timeout=url_budget)
            for p in pending:
                p.cancel()
            for d in done:
                if not d.cancelled() and d.exception() is None:
                    url_results.append(d.result())

    url_analyses = [r.analysis for r in url_results]
    url_score: float | None = (
        max((r.score for r in url_results), default=0.0) if target_urls else None
    )
    url_findings_dicts = [
        f.model_dump() for r in url_results for f in r.analysis.findings
    ]

    active_overrides: list[str] = []
    if has_link and any(h.rule_id.endswith(":sensitive_data") for h in rule_hits):
        active_overrides.append("otp_plus_link")
    for r in url_results:
        for ov in r.overrides:
            if ov not in active_overrides:
                active_overrides.append(ov)

    remaining_for_llm = deadline - _clock()
    if remaining_for_llm <= 0:
        llm_result, degraded = None, True
        degraded_reason = "budget_exhausted"
    else:
        llm_result, degraded = await analyze_with_llm(
            normalized_text=norm.normalized,
            rule_hits=rule_hits,
            url_findings=url_findings_dicts,
            output_language=request.output_language,
            timeout_seconds=min(_LLM_CAP_SECONDS, remaining_for_llm),
        )
        degraded_reason = get_last_degraded_reason()

    llm_flags = (
        validate_llm_flags(llm_result.red_flags, norm)
        if llm_result is not None
        else []
    )
    llm_score = float(llm_result.risk_score) if llm_result is not None else None

    fusion_result = fuse(
        components={
            "rules": rules_score,
            "url": url_score,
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
        degraded_reason=degraded_reason if (degraded and settings.app_debug) else None,
        rule_tactics=[h.tactic for h in rule_hits],
        urls=url_analyses,
        output_language=request.output_language,
    )
