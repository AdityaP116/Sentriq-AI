import pytest

from app.core.rules import evaluate_rules


@pytest.mark.parametrize(
    ("category_prefix", "positive_text", "negative_text"),
    [
        (
            "en:urgency",
            "Please update your details within 24 hours.",
            "Your monthly statement is ready to view anytime.",
        ),
        (
            "en:fake_authority",
            "This is a notice from Cyber Cell regarding your number.",
            "We hope you enjoy your new phone.",
        ),
        (
            "en:sensitive_data",
            "Please share OTP to complete verification.",
            "Do not forget to bring your umbrella today.",
        ),
        (
            "en:payment_demand",
            "Pay a refundable deposit of Rs 500 to start.",
            "Your order has been delivered at the front desk.",
        ),
        (
            "en:threat_fear",
            "Your account will be blocked if you do not respond.",
            "Thank you for banking with us this year.",
        ),
        (
            "en:greed",
            "Congratulations! You won a prize in our annual draw.",
            "Your grocery receipt is attached below.",
        ),
        (
            "en:isolation",
            "Do not tell anyone about this investigation.",
            "Feel free to share this newsletter with friends.",
        ),
    ],
)
def test_rule_categories_positive_and_negative(
    category_prefix: str,
    positive_text: str,
    negative_text: str,
) -> None:
    pos_hits = evaluate_rules(positive_text)
    assert any(h.rule_id == category_prefix for h in pos_hits)
    for hit in pos_hits:
        assert positive_text[hit.span_start : hit.span_end] == hit.text
        assert hit.weight > 0
        assert hit.reason
        assert hit.tactic

    neg_hits = evaluate_rules(negative_text)
    assert not any(h.rule_id == category_prefix for h in neg_hits)


def test_hinglish_rules_positive() -> None:
    text = "Turant apna OTP bhejo warna account band ho jayega, kisi ko mat batana."
    hits = evaluate_rules(text)
    rule_ids = {h.rule_id for h in hits}
    assert "hinglish:urgency" in rule_ids
    assert "hinglish:sensitive_data" in rule_ids
    assert "hinglish:threat_fear" in rule_ids
    assert "hinglish:isolation" in rule_ids


def test_rules_edge_empty_and_long() -> None:
    assert evaluate_rules("") == []
    assert evaluate_rules("   \n  ") == []
    long_text = ("hello world " * 400) + "act now"
    hits = evaluate_rules(long_text)
    assert any(h.rule_id == "en:urgency" for h in hits)
