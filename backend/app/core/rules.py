import json
import re
from pathlib import Path

from app.models.schemas import RuleHit

_LEXICON_DIR = Path(__file__).resolve().parent.parent / "data" / "lexicons"
_DEFAULT_LANGS = ("en", "hinglish")


def _load_lexicons(
    langs: tuple[str, ...] = _DEFAULT_LANGS,
    lexicon_dir: Path = _LEXICON_DIR,
) -> dict[str, dict]:
    """Load and merge phrase lexicons for the given languages."""
    merged: dict[str, dict] = {}
    for lang in langs:
        path = lexicon_dir / f"{lang}.json"
        if not path.exists():
            continue
        with path.open("r", encoding="utf-8") as f:
            data = json.load(f)
        for category, spec in data.items():
            key = f"{lang}:{category}"
            merged[key] = spec
    return merged


def evaluate_rules(
    text: str,
    lexicons: dict[str, dict] | None = None,
) -> list[RuleHit]:
    """Run lexicon-based rules against input text and return all RuleHit matches."""
    if not text or not text.strip():
        return []

    active_lexicons = lexicons if lexicons is not None else _load_lexicons()
    hits: list[RuleHit] = []

    for rule_id, spec in active_lexicons.items():
        tactic = spec["tactic"]
        weight = float(spec["weight"])
        reason = spec["reason"]
        for phrase in spec.get("phrases", []):
            pattern = re.compile(rf"\b{re.escape(phrase)}\b", re.IGNORECASE)
            for match in pattern.finditer(text):
                hits.append(
                    RuleHit(
                        rule_id=rule_id,
                        span_start=match.start(),
                        span_end=match.end(),
                        text=match.group(0),
                        reason=reason,
                        tactic=tactic,
                        weight=weight,
                    )
                )

    hits.sort(key=lambda h: (h.span_start, -h.weight))
    return hits
