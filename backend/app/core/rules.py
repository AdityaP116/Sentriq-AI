import json
import math
import re
from pathlib import Path

from app.models.schemas import RuleHit

_DATA_DIR = Path(__file__).resolve().parent.parent / "data"
_LEXICON_DIR = _DATA_DIR / "lexicons"
_ALLOWLIST_PATH = _DATA_DIR / "sender_allowlist.json"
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


def _load_allowlist(path: Path = _ALLOWLIST_PATH) -> list[dict]:
    if not path.exists():
        return []
    with path.open("r", encoding="utf-8") as f:
        return json.load(f)


def compute_rules_score(
    hits: list[RuleHit],
    text: str,
    has_link: bool = False,
    allowlist: list[dict] | None = None,
) -> float:
    """Convert rule hits to a 0-100 score with diminishing returns and allowlist."""
    if not hits:
        return 0.0

    total_weight = sum(h.weight for h in hits)
    raw_score = 100.0 * (1.0 - math.exp(-0.9 * total_weight))

    lowered = text.lower()
    templates = allowlist if allowlist is not None else _load_allowlist()
    best_reduction = 0.0
    for tmpl in templates:
        patterns = tmpl.get("patterns", [])
        if any(p.lower() in lowered for p in patterns):
            best_reduction = max(best_reduction, float(tmpl.get("reduction", 0.0)))

    if best_reduction > 0.0:
        raw_score *= 1.0 - best_reduction
        if has_link:
            raw_score = max(raw_score, 20.0)

    return round(max(0.0, min(100.0, raw_score)), 2)
