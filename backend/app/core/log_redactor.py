import logging
import re

_EMAIL_RE = re.compile(r"\b[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}\b")
_UPI_RE = re.compile(
    r"\b[a-zA-Z0-9._-]{2,}@(?:okicici|okhdfcbank|oksbi|okaxis|ybl|ibl|axl|paytm|upi|apl|icici|sbi|hdfcbank|axisbank|kotak|indus|federal)\b",
    re.IGNORECASE,
)
_PHONE_RE = re.compile(
    r"(?<!\d)(?:\+91[\s-]?)?[6-9]\d{9}(?!\d)"
    r"|(?<!\d)\+\d{1,3}[\s-]?\d{4,5}[\s-]?\d{4,6}(?!\d)"
)
_OTP_RE = re.compile(r"(?<!\d)\d{4,8}(?!\d)")


def redact_pii(text: str) -> str:
    """Redact emails, UPI IDs, phone numbers, and 4-8 digit OTP-like numbers."""
    if not text:
        return text
    s = _EMAIL_RE.sub("[REDACTED_EMAIL]", text)
    s = _UPI_RE.sub("[REDACTED_UPI]", s)
    s = _PHONE_RE.sub("[REDACTED_PHONE]", s)
    s = _OTP_RE.sub("[REDACTED_OTP]", s)
    return s


class PIIRedactingFilter(logging.Filter):
    """Logging filter that redacts PII from log messages and args."""

    def filter(self, record: logging.LogRecord) -> bool:
        if isinstance(record.msg, str):
            rendered = record.getMessage()
            record.msg = redact_pii(rendered)
            record.args = ()
        return True


def install_log_redaction() -> None:
    """Attach PIIRedactingFilter to the root logger and standard web loggers."""
    filt = PIIRedactingFilter()
    for name in ("", "uvicorn", "uvicorn.error", "uvicorn.access", "fastapi"):
        logger = logging.getLogger(name)
        if not any(isinstance(f, PIIRedactingFilter) for f in logger.filters):
            logger.addFilter(filt)
