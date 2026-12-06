import unicodedata
from dataclasses import dataclass

_ZERO_WIDTH_CHARS = frozenset({
    "\u200b",  # zero-width space
    "\u200c",  # zero-width non-joiner
    "\u200d",  # zero-width joiner
    "\ufeff",  # BOM / zero-width no-break space
    "\u2060",  # word joiner
    "\u00ad",  # soft hyphen
})


@dataclass
class NormalizedInput:
    """Normalized text paired with character-level index mapping back to original."""

    original: str
    normalized: str
    norm_to_orig_start: list[int]
    norm_to_orig_end: list[int]

    def map_span(self, norm_start: int, norm_end: int) -> tuple[int, int]:
        """Map a [norm_start, norm_end) span in normalized text back to original text."""
        if not self.normalized or norm_start >= norm_end:
            return (0, 0)
        clamped_start = max(0, min(norm_start, len(self.normalized) - 1))
        clamped_end = max(clamped_start + 1, min(norm_end, len(self.normalized)))
        return (
            self.norm_to_orig_start[clamped_start],
            self.norm_to_orig_end[clamped_end - 1],
        )


def normalize_input(text: str) -> NormalizedInput:
    """Apply NFKC normalization, strip zero-width chars, and track original offsets."""
    if not text:
        return NormalizedInput(
            original="",
            normalized="",
            norm_to_orig_start=[],
            norm_to_orig_end=[],
        )

    norm_chars: list[str] = []
    starts: list[int] = []
    ends: list[int] = []

    for idx, ch in enumerate(text):
        if ch in _ZERO_WIDTH_CHARS:
            continue
        nfkc = unicodedata.normalize("NFKC", ch)
        for nch in nfkc:
            norm_chars.append(nch)
            starts.append(idx)
            ends.append(idx + 1)

    return NormalizedInput(
        original=text,
        normalized="".join(norm_chars),
        norm_to_orig_start=starts,
        norm_to_orig_end=ends,
    )
