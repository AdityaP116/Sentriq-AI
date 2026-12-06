import logging

from app.core.log_redactor import PIIRedactingFilter, redact_pii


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
