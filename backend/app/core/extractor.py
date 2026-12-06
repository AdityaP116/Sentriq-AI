import json
import re
from pathlib import Path

from app.models.schemas import ExtractedEntities

_DATA_DIR = Path(__file__).resolve().parent.parent / "data"
_BRANDS_PATH = _DATA_DIR / "brands.json"

# Obfuscated and standard URLs: hxxp(s)://, http(s)://, www., or domain[.]tld / domain(dot)tld
_URL_PATTERN = re.compile(
    r"(?:(?:hxxps?|https?)://|www\.)[^\s<>\"']+"
    r"|\b(?:[a-zA-Z0-9-]+\.)*[a-zA-Z0-9-]+(?:\[\.\]|\(dot\)|\[dot\])[a-zA-Z]{2,}(?:/[^\s<>\"']*)?",
    re.IGNORECASE,
)

# Emails: local@domain.tld (contains a dot after @)
_EMAIL_PATTERN = re.compile(
    r"\b[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}\b"
)

# UPI IDs: handle@bankhandle (no dot after @)
_UPI_PATTERN = re.compile(
    r"\b[a-zA-Z0-9._-]{2,}@(?:okicici|okhdfcbank|oksbi|okaxis|ybl|ibl|axl|paytm|upi|apl|icici|sbi|hdfcbank|axisbank|kotak|indus|federal)\b",
    re.IGNORECASE,
)

# Phone numbers: +91 / 0-prefixed 10-digit Indian mobile numbers or international +CC numbers
_PHONE_PATTERN = re.compile(
    r"(?<!\d)(?:\+91[\s-]?)?[6-9]\d{9}(?!\d)"
    r"|(?<!\d)\+\d{1,3}[\s-]?\d{4,5}[\s-]?\d{4,6}(?!\d)"
)

# Currency amounts: ₹5,000, Rs. 500, INR 10000, $250
_AMOUNT_PATTERN = re.compile(
    r"(?:₹|Rs\.?|INR|\$)\s?\d[\d,]*(?:\.\d{1,2})?",
    re.IGNORECASE,
)


def _load_brands(path: Path = _BRANDS_PATH) -> list[dict]:
    if not path.exists():
        return []
    with path.open("r", encoding="utf-8") as f:
        return json.load(f)


def _dedupe_preserve_order(items: list[str]) -> list[str]:
    seen: set[str] = set()
    result: list[str] = []
    for item in items:
        if item not in seen:
            seen.add(item)
            result.append(item)
    return result


def extract_entities(
    text: str,
    brands_data: list[dict] | None = None,
) -> ExtractedEntities:
    """Extract URLs (including obfuscated), phones, emails, UPI IDs, amounts, and brands."""
    if not text or not text.strip():
        return ExtractedEntities()

    brands_list = brands_data if brands_data is not None else _load_brands()

    urls = _dedupe_preserve_order(_URL_PATTERN.findall(text))
    emails = _dedupe_preserve_order(_EMAIL_PATTERN.findall(text))
    upi_ids = _dedupe_preserve_order(_UPI_PATTERN.findall(text))
    phones = _dedupe_preserve_order([p.strip() for p in _PHONE_PATTERN.findall(text)])
    amounts = _dedupe_preserve_order([a.strip() for a in _AMOUNT_PATTERN.findall(text)])

    matched_brands: list[str] = []
    for entry in brands_list:
        brand_name = entry.get("brand", "")
        aliases = entry.get("aliases", [])
        for alias in aliases:
            pattern = re.compile(rf"\b{re.escape(alias)}\b", re.IGNORECASE)
            if pattern.search(text):
                matched_brands.append(brand_name)
                break

    return ExtractedEntities(
        urls=urls,
        phones=phones,
        emails=emails,
        upi_ids=upi_ids,
        amounts=amounts,
        brands=_dedupe_preserve_order(matched_brands),
    )
