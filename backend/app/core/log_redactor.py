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
# Mask 4-8 digit OTP-like numbers (including otp=/pin=/code=),
# while leaving port numbers (:8000), key=value metrics (port=8000), and durations (1234ms) intact.
_OTP_RE = re.compile(
    r"(?i)(?:(?<=otp=)|(?<=pin=)|(?<=code=)|(?<![:=.\w]))\b\d{4,8}\b(?!(?:ms|s)\b)"
)

_FACTORY_INSTALLED = False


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
        if record.exc_text:
            record.exc_text = redact_pii(record.exc_text)
        return True


class PIIRedactingFormatter(logging.Formatter):
    """Formatter wrapper that redacts both formatted messages and exc_info tracebacks."""

    def __init__(self, base: logging.Formatter | None = None) -> None:
        super().__init__()
        self._base = base or logging.Formatter(
            "%(levelname)s:%(name)s:%(message)s"
        )

    def format(self, record: logging.LogRecord) -> str:
        return redact_pii(self._base.format(record))


def install_log_redaction() -> None:
    """Install log redaction via LogRecordFactory (preserving args) and handler formatters."""
    global _FACTORY_INSTALLED
    if not _FACTORY_INSTALLED:
        _FACTORY_INSTALLED = True
        orig_factory = logging.getLogRecordFactory()

        def redacting_factory(*args, **kwargs) -> logging.LogRecord:
            record = orig_factory(*args, **kwargs)
            if isinstance(record.msg, str):
                record.msg = redact_pii(record.msg)
            if isinstance(record.args, tuple):
                record.args = tuple(
                    redact_pii(a) if isinstance(a, str) else a for a in record.args
                )
            return record

        logging.setLogRecordFactory(redacting_factory)

    for name in ("", "uvicorn", "uvicorn.error", "uvicorn.access", "fastapi"):
        logger = logging.getLogger(name)
        for handler in logger.handlers:
            if not isinstance(handler.formatter, PIIRedactingFormatter):
                handler.setFormatter(PIIRedactingFormatter(handler.formatter))
