import httpx
import pytest

from app.core.ssrf_guard import (
    SSRFError,
    safe_head_with_redirects,
    validate_and_pin,
)


@pytest.mark.parametrize(
    "blocked_url",
    [
        "http://127.0.0.1/admin",
        "http://localhost/admin",
        "http://10.0.0.1/internal",
        "http://172.16.0.1/internal",
        "http://192.168.1.1/router",
        "http://169.254.169.254/latest/meta-data/",
        "http://[::1]/",
        "http://[fe80::1]/",
        "http://[fc00::1]/",
        "http://[::ffff:127.0.0.1]/",
        "http://2130706433/",
        "http://0x7f000001/",
        "http://0177.0.0.1/",
        "http://0x7f.0.0.1/",
        "http://good.com@127.0.0.1/",
        "file:///etc/passwd",
        "ftp://example.com/file",
        "gopher://example.com:70/",
        "http://example.com:22/",
        "https://example.com:8080/",
    ],
)
def test_ssrf_guard_blocks_unsafe_targets(blocked_url: str) -> None:
    with pytest.raises(SSRFError):
        validate_and_pin(blocked_url, resolver=lambda h, p: ["127.0.0.1"])


def test_ssrf_guard_allows_public_ip_and_pins() -> None:
    target = validate_and_pin(
        "https://example.com/login",
        resolver=lambda h, p: ["93.184.216.34"],
    )
    assert target.hostname == "example.com"
    assert target.pinned_ip == "93.184.216.34"
    assert target.port == 443


@pytest.mark.asyncio
async def test_redirect_to_private_ip_blocked() -> None:
    def resolver(host: str, port: int) -> list[str]:
        if host == "public.example":
            return ["93.184.216.34"]
        return ["10.0.0.5"]

    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(302, headers={"Location": "http://internal.example/secret"})

    transport = httpx.MockTransport(handler)
    with pytest.raises(SSRFError):
        await safe_head_with_redirects(
            "https://public.example/",
            resolver=resolver,
            transport=transport,
        )


@pytest.mark.asyncio
async def test_dns_rebinding_blocked() -> None:
    calls = [0]

    def rebinding_resolver(host: str, port: int) -> list[str]:
        calls[0] += 1
        return ["93.184.216.34"] if calls[0] == 1 else ["127.0.0.1"]

    # First validation succeeds
    t1 = validate_and_pin("https://rebind.example/", resolver=rebinding_resolver)
    assert t1.pinned_ip == "93.184.216.34"

    # Second resolution (e.g. on redirect hop) returns private IP -> blocked
    with pytest.raises(SSRFError):
        validate_and_pin("https://rebind.example/", resolver=rebinding_resolver)


@pytest.mark.asyncio
async def test_response_size_cap_enforced() -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(200, content=b"x" * 200)

    transport = httpx.MockTransport(handler)
    with pytest.raises(SSRFError, match="byte cap"):
        await safe_head_with_redirects(
            "https://public.example/",
            resolver=lambda h, p: ["93.184.216.34"],
            transport=transport,
            max_bytes=50,
        )


def test_validate_and_pin_prefers_ipv4_with_ipv6_fallback() -> None:
    target = validate_and_pin(
        "https://dualstack.example/",
        resolver=lambda h, p: ["2606:2800:220:1:248:1893:25c8:1946", "93.184.216.34"],
    )
    assert target.pinned_ip == "93.184.216.34"
    assert target.pinned_ips == ("93.184.216.34", "2606:2800:220:1:248:1893:25c8:1946")
