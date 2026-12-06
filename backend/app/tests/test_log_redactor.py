import io
import logging

from app.core.log_redactor import (
    PIIRedactingFilter,
    PIIRedactingFormatter,
    install_log_redaction,
    redact_pii,
)


def test_redact_pii_masks_phone_email_upi_and_otp() -> None:
    msg = (
        "Call +91-9876543210 or 9123456789, email user@example.com, "
        "pay fraud@okicici, OTP is 482910."
    )
    redacted = redact_pii(msg)
    assert "9876543210" not in redacted
    assert "9123456789" not in redacted
    assert "user@example.com" not in redacted
    assert "fraud@okicici" not in redacted
    assert "482910" not in redacted
    assert "[REDACTED_PHONE]" in redacted
    assert "[REDACTED_EMAIL]" in redacted
    assert "[REDACTED_UPI]" in redacted
    assert "[REDACTED_OTP]" in redacted


def test_redact_pii_leaves_metrics_intact_while_masking_otp_and_phone() -> None:
    line = "status=429 port=8000 elapsed=1234ms 127.0.0.1:8011 otp=482913 OTP 482913 phone +91-9876543210"
    redacted = redact_pii(line)
    assert "status=429" in redacted
    assert "port=8000" in redacted
    assert "elapsed=1234ms" in redacted
    assert "127.0.0.1:8011" in redacted
    assert "482913" not in redacted
    assert "9876543210" not in redacted
    assert "[REDACTED_OTP]" in redacted
    assert "[REDACTED_PHONE]" in redacted


def test_uvicorn_style_5_arg_access_record_does_not_crash() -> None:
    install_log_redaction()
    logger = logging.getLogger("test.uvicorn.access")
    record = logger.makeRecord(
        "test.uvicorn.access",
        logging.INFO,
        "",
        0,
        '%s - "%s %s HTTP/%s" %d',
        ("127.0.0.1:54321", "GET", "/api/v1/health?phone=+91-9876543210", "1.1", 200),
        None,
    )
    assert len(record.args) == 5
    fmt = PIIRedactingFormatter()
    formatted = fmt.format(record)
    assert "9876543210" not in formatted
    assert "[REDACTED_PHONE]" in formatted


def test_child_logger_and_exc_info_traceback_redacted() -> None:
    install_log_redaction()
    buf = io.StringIO()
    handler = logging.StreamHandler(buf)
    handler.setFormatter(PIIRedactingFormatter())

    root = logging.getLogger()
    root.addHandler(handler)
    child = logging.getLogger("app.core.llm_reasoner")
    try:
        try:
            raise ValueError("Failed for user@example.com OTP 482913 phone 9876543210")
        except ValueError:
            child.exception("Child logger failure for +91-9876543210")
        output = buf.getvalue()
        assert "user@example.com" not in output
        assert "482913" not in output
        assert "9876543210" not in output
        assert "[REDACTED_EMAIL]" in output
        assert "[REDACTED_OTP]" in output
        assert "[REDACTED_PHONE]" in output
    finally:
        root.removeHandler(handler)


def test_pii_redacting_filter_applies_to_logger_records(caplog) -> None:
    logger = logging.getLogger("test.redactor")
    filt = PIIRedactingFilter()
    logger.addFilter(filt)
    try:
        with caplog.at_level(logging.WARNING, logger="test.redactor"):
            logger.warning("User %s sent OTP %s", "9876543210", "123456")
        assert "9876543210" not in caplog.text
        assert "123456" not in caplog.text
        assert "[REDACTED_PHONE]" in caplog.text
        assert "[REDACTED_OTP]" in caplog.text
    finally:
        logger.removeFilter(filt)
