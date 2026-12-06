from app.core.input_handler import normalize_input
from app.core.span_validation import validate_llm_flags
from app.models.schemas import LLMFlag


def test_span_validation_keeps_real_and_drops_hallucinated() -> None:
    text = "Your account will be blocked in 24 hours. Click now."
    flags = [
        LLMFlag(text="account will be blocked", reason="Threat", tactic="fear"),
        LLMFlag(text="send Rs 50000 immediately", reason="Hallucinated", tactic="greed"),
    ]
    validated = validate_llm_flags(flags, text)
    assert len(validated) == 1
    assert validated[0].text == "account will be blocked"
    start, end = validated[0].span
    assert text[start:end] == "account will be blocked"


def test_span_validation_case_and_whitespace_tolerant() -> None:
    text = "Please   SHARE   otp\nnow to verify."
    flags = [
        LLMFlag(text="share otp now", reason="Requests OTP", tactic="trust_exploitation")
    ]
    validated = validate_llm_flags(flags, text)
    assert len(validated) == 1
    start, end = validated[0].span
    assert text[start:end] == "SHARE   otp\nnow"


def test_span_validation_maps_back_with_zero_width_chars() -> None:
    original = "Your a\u200bcc\u200dount is\ufeff blocked"
    norm = normalize_input(original)
    assert norm.normalized == "Your account is blocked"
    flags = [LLMFlag(text="account is blocked", reason="Threat", tactic="fear")]
    validated = validate_llm_flags(flags, norm)
    assert len(validated) == 1
    start, end = validated[0].span
    assert original[start:end] == "a\u200bcc\u200dount is\ufeff blocked"


def test_span_validation_edge_empty_inputs() -> None:
    assert validate_llm_flags([], "some text") == []
    assert validate_llm_flags([LLMFlag(text="   ", reason="blank")], "some text") == []
    assert validate_llm_flags([LLMFlag(text="abc", reason="r")], "") == []
