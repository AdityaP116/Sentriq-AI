import ipaddress
import socket
import ssl
from dataclasses import dataclass
from typing import Any, Callable
from urllib.parse import urljoin, urlparse

import httpx

ALLOWED_SCHEMES = frozenset({"http", "https"})
ALLOWED_PORTS = frozenset({80, 443})
MAX_REDIRECTS = 5
HOP_TIMEOUT_SECONDS = 3.0
MAX_RESPONSE_BYTES = 65_536  # 64 KB cap

_METADATA_IPS = frozenset({"169.254.169.254", "fd00:ec2::254"})


class SSRFError(ValueError):
    """Raised when a URL or resolved IP violates SSRF policy."""


@dataclass(frozen=True)
class ValidatedTarget:
    scheme: str
    hostname: str
    port: int
    pinned_ip: str
    url: str
    pinned_ips: tuple[str, ...] = ()


def _is_ip_safe(ip_obj: ipaddress.IPv4Address | ipaddress.IPv6Address) -> bool:
    if isinstance(ip_obj, ipaddress.IPv6Address) and ip_obj.ipv4_mapped is not None:
        ip_obj = ip_obj.ipv4_mapped

    if str(ip_obj) in _METADATA_IPS:
        return False
    if (
        ip_obj.is_private
        or ip_obj.is_loopback
        or ip_obj.is_link_local
        or ip_obj.is_multicast
        or ip_obj.is_reserved
        or ip_obj.is_unspecified
    ):
        return False
    return True


def _parse_obfuscated_ip(host: str) -> ipaddress.IPv4Address | ipaddress.IPv6Address | None:
    """Detect standard, decimal, hex, or octal IP literals."""
    stripped = host.strip("[]")
    try:
        return ipaddress.ip_address(stripped)
    except ValueError:
        pass

    # Decimal integer IP (e.g., 2130706433) or hex integer IP (e.g., 0x7f000001)
    if stripped.isdigit() or stripped.lower().startswith("0x"):
        try:
            val = int(stripped, 0)
            if 0 <= val <= 0xFFFFFFFF:
                return ipaddress.IPv4Address(val)
        except ValueError:
            pass

    # Dotted octal/hex (e.g., 0177.0.0.1)
    parts = stripped.split(".")
    if len(parts) == 4 and all(p.startswith(("0", "0x", "0X")) or p.isdigit() for p in parts):
        try:
            octets = [int(p, 0) for p in parts]
            if all(0 <= o <= 255 for o in octets):
                return ipaddress.IPv4Address(bytes(octets))
        except ValueError:
            pass

    return None


def _default_resolver(hostname: str, port: int) -> list[str]:
    infos = socket.getaddrinfo(hostname, port, type=socket.SOCK_STREAM)
    return [str(info[4][0]) for info in infos]


def validate_and_pin(
    url: str,
    resolver: Callable[[str, int], list[str]] | None = None,
) -> ValidatedTarget:
    """Validate scheme, port, hostname, and DNS resolution; return pinned IP."""
    parsed = urlparse(url)
    scheme = parsed.scheme.lower()
    if scheme not in ALLOWED_SCHEMES:
        raise SSRFError(f"Blocked scheme: {scheme or 'missing'}")

    hostname = (parsed.hostname or "").strip().rstrip(".").lower()
    if not hostname:
        raise SSRFError("Missing hostname")

    if hostname == "localhost" or hostname.endswith((".localhost", ".local", ".internal")):
        raise SSRFError(f"Blocked hostname: {hostname}")

    port = parsed.port if parsed.port is not None else (443 if scheme == "https" else 80)
    if port not in ALLOWED_PORTS:
        raise SSRFError(f"Blocked port: {port}")

    # Check literal / obfuscated IP first
    literal_ip = _parse_obfuscated_ip(hostname)
    if literal_ip is not None:
        if not _is_ip_safe(literal_ip):
            raise SSRFError(f"Blocked IP address: {literal_ip}")
        return ValidatedTarget(
            scheme=scheme,
            hostname=hostname,
            port=port,
            pinned_ip=str(literal_ip),
            url=url,
        )

    resolve_fn = resolver or _default_resolver
    try:
        ips = resolve_fn(hostname, port)
    except OSError as exc:
        raise SSRFError(f"DNS resolution failed for {hostname}: {exc}") from exc

    if not ips:
        raise SSRFError(f"No DNS records for {hostname}")

    deduped_ips: list[str] = []
    for ip_str in ips:
        ip_obj = ipaddress.ip_address(ip_str)
        if not _is_ip_safe(ip_obj):
            raise SSRFError(f"Blocked resolved IP {ip_str} for {hostname}")
        if ip_str not in deduped_ips:
            deduped_ips.append(ip_str)

    # Prefer IPv4 first if available, keeping IPv6 as fallback
    v4 = [ip for ip in deduped_ips if ":" not in ip]
    v6 = [ip for ip in deduped_ips if ":" in ip]
    ordered_ips = tuple(v4 + v6)

    return ValidatedTarget(
        scheme=scheme,
        hostname=hostname,
        port=port,
        pinned_ip=ordered_ips[0],
        url=url,
        pinned_ips=ordered_ips,
    )


async def safe_head_with_redirects(
    url: str,
    *,
    resolver: Callable[[str, int], list[str]] | None = None,
    transport: httpx.AsyncBaseTransport | None = None,
    max_bytes: int = MAX_RESPONSE_BYTES,
) -> tuple[list[str], int | None]:
    """Follow up to MAX_REDIRECTS HEAD hops, re-validating and pinning IP at each hop."""
    chain: list[str] = [url]
    current_url = url
    last_status: int | None = None

    for _ in range(MAX_REDIRECTS + 1):
        target = validate_and_pin(current_url, resolver=resolver)
        parsed = urlparse(current_url)
        path_q = parsed.path or "/"
        if parsed.query:
            path_q = f"{path_q}?{parsed.query}"

        ip_host = (
            f"[{target.pinned_ip}]" if ":" in target.pinned_ip else target.pinned_ip
        )
        pinned_url = f"{target.scheme}://{ip_host}:{target.port}{path_q}"
        headers = {"Host": target.hostname}
        extensions = {"sni_hostname": target.hostname} if target.scheme == "https" else {}

        async with httpx.AsyncClient(
            transport=transport,
            follow_redirects=False,
            timeout=HOP_TIMEOUT_SECONDS,
            cookies=None,
        ) as client:
            async with client.stream(
                "HEAD",
                pinned_url,
                headers=headers,
                extensions=extensions,
            ) as resp:
                last_status = resp.status_code
                total = 0
                async for chunk in resp.aiter_bytes():
                    total += len(chunk)
                    if total > max_bytes:
                        raise SSRFError(f"Response exceeded {max_bytes} byte cap")

                if 300 <= resp.status_code < 400 and "location" in resp.headers:
                    if len(chain) > MAX_REDIRECTS:
                        break
                    next_url = urljoin(current_url, resp.headers["location"])
                    chain.append(next_url)
                    current_url = next_url
                    continue
                break

    return chain, last_status


def safe_tls_check(
    hostname: str,
    port: int,
    pinned_ip: str | tuple[str, ...],
    timeout: float = 5.0,
) -> dict[str, Any]:
    """Perform a TLS handshake directly against validated pinned IP(s) with SNI=hostname."""
    ctx = ssl.create_default_context()
    ips = (pinned_ip,) if isinstance(pinned_ip, str) else pinned_ip
    last_exc: Exception | None = None
    for ip in ips:
        try:
            with socket.create_connection((ip, port), timeout=timeout) as sock:
                with ctx.wrap_socket(sock, server_hostname=hostname) as ssock:
                    cert = ssock.getpeercert() or {}
                    return {
                        "valid": True,
                        "ip": ip,
                        "issuer": dict(x[0] for x in cert.get("issuer", ())),
                        "not_after": cert.get("notAfter"),
                    }
        except OSError as exc:
            last_exc = exc
            continue
    assert last_exc is not None
    raise last_exc
