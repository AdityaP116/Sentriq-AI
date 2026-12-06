from app.core.extractor import extract_entities


def test_extract_urls_and_obfuscated_urls() -> None:
    text = (
        "Visit https://example.com/login or hxxp://hdfc-kyc[.]xyz/verify "
        "and backup.example(dot)org/path"
    )
    res = extract_entities(text)
    assert "https://example.com/login" in res.urls
    assert "hxxp://hdfc-kyc[.]xyz/verify" in res.urls
    assert "backup.example(dot)org/path" in res.urls


def test_extract_phones_emails_upi_amounts_brands() -> None:
    text = (
        "Dear HDFC Bank user, call +91-9876543210 or 9123456789, "
        "email support@fake-hdfc.xyz, or pay Rs. 5,000 / ₹499 to refund@okicici."
    )
    res = extract_entities(text)
    assert "+91-9876543210" in res.phones
    assert "9123456789" in res.phones
    assert "support@fake-hdfc.xyz" in res.emails
    assert "refund@okicici" in res.upi_ids
    assert "Rs. 5,000" in res.amounts
    assert "₹499" in res.amounts
    assert "HDFC Bank" in res.brands


def test_extract_negative_clean_message() -> None:
    text = "Hey, are we still meeting for lunch at 1 pm tomorrow?"
    res = extract_entities(text)
    assert res.urls == []
    assert res.phones == []
    assert res.emails == []
    assert res.upi_ids == []
    assert res.amounts == []
    assert res.brands == []


def test_extract_edge_empty_and_whitespace() -> None:
    assert extract_entities("").urls == []
    assert extract_entities("   \n\t  ").brands == []


def test_extract_edge_long_and_unusual_chars() -> None:
    text = ("🚀✨ " * 500) + " Pay INR 10000 to claim@ybl"
    res = extract_entities(text)
    assert "INR 10000" in res.amounts
    assert "claim@ybl" in res.upi_ids
