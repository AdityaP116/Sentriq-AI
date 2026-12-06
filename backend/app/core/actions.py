import json
from pathlib import Path

from app.config import VERDICT_HIGH_RISK
from app.models.schemas import ScamType, Verdict

_ACTIONS_PATH = Path(__file__).resolve().parent.parent / "data" / "actions.json"

# Mandatory actions for High Risk responses (FR-EG-5)
MANDATORY_HIGH_RISK_ACTIONS: list[str] = [
    "Do not click any links or reply to the sender",
    "Do not share OTP, PIN, or passwords",
    "Verify through the official app or number printed on your card or website",
    "Report this message",
    "Block the sender",
]


def _load_actions(path: Path = _ACTIONS_PATH) -> dict:
    if not path.exists():
        return {}
    with path.open("r", encoding="utf-8") as f:
        return json.load(f)


def get_guidance(
    scam_type: ScamType,
    verdict: Verdict,
    output_language: str = "en",
    llm_actions: list[str] | None = None,
    llm_legit_version: str | None = None,
) -> tuple[list[str], str, str]:
    """Return (recommended_actions, legit_version, tip) for the given scam_type."""
    data = _load_actions()
    lang_block = data.get(output_language) or data.get("en", {})
    entry = lang_block.get(scam_type) or lang_block.get("default") or {}

    actions: list[str] = list(entry.get("actions", []))
    for extra in llm_actions or []:
        if extra and extra not in actions:
            actions.append(extra)

    if verdict == VERDICT_HIGH_RISK:
        for req in MANDATORY_HIGH_RISK_ACTIONS:
            if req not in actions:
                actions.append(req)

    legit_version = llm_legit_version or entry.get(
        "legit_version",
        "Official organisations never pressure you for OTPs, PINs, or urgent payments.",
    )
    tip = entry.get("tip", "Verify through an official channel before acting.")
    return actions, legit_version, tip
