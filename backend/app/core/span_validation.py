import re

from app.core.input_handler import NormalizedInput, normalize_input
from app.models.schemas import LLMFlag, RedFlag


def _build_ws_tolerant_pattern(flag_text: str) -> re.Pattern[str] | None:
    """Build a case-insensitive regex where any whitespace run matches \\s+."""
    stripped = flag_text.strip()
    if not stripped:
        return None
    tokens = stripped.split()
    escaped = [re.escape(tok) for tok in tokens]
    return re.compile(r"\s+".join(escaped), re.IGNORECASE)


def validate_llm_flags(
    flags: list[LLMFlag],
    norm_input: NormalizedInput | str,
) -> list[RedFlag]:
    """Validate LLM flags against normalized input and map spans to original text."""
    if isinstance(norm_input, str):
        norm_input = normalize_input(norm_input)

    if not norm_input.normalized or not flags:
        return []

    validated: list[RedFlag] = []
    for flag in flags:
        pattern = _build_ws_tolerant_pattern(flag.text)
        if pattern is None:
            continue
        match = pattern.search(norm_input.normalized)
        if match is None:
            continue
        orig_start, orig_end = norm_input.map_span(match.start(), match.end())
        validated.append(
            RedFlag(
                source="llm",
                text=norm_input.original[orig_start:orig_end],
                span=(orig_start, orig_end),
                reason=flag.reason,
                tactic=flag.tactic,
                severity="high",
            )
        )
    return validated
