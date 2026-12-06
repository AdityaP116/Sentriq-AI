import time
from collections import defaultdict, deque
from typing import Callable

from fastapi import Request
from fastapi.responses import JSONResponse

from app.config import settings


class PerProcessRateLimiter:
    """In-memory sliding-window (60 s) rate limiter.

    Note: limits are enforced per-process in memory. For multi-worker deployments,
    use an external shared store (e.g. Redis).
    """

    def __init__(
        self,
        limit_per_min: int | None = None,
        window_seconds: float = 60.0,
        clock: Callable[[], float] = time.monotonic,
    ) -> None:
        self.limit_per_min = limit_per_min
        self.window_seconds = window_seconds
        self.clock = clock
        self._hits: dict[str, deque[float]] = defaultdict(deque)

    def reset(self) -> None:
        self._hits.clear()

    def _evict_stale(self, cutoff: float) -> None:
        stale_ips = [
            ip for ip, dq in self._hits.items() if not dq or dq[-1] <= cutoff
        ]
        for ip in stale_ips:
            del self._hits[ip]

    def allow(self, client_ip: str) -> bool:
        limit = (
            self.limit_per_min
            if self.limit_per_min is not None
            else settings.rate_limit_per_min
        )
        now = self.clock()
        cutoff = now - self.window_seconds
        self._evict_stale(cutoff)
        bucket = self._hits[client_ip]
        while bucket and bucket[0] <= cutoff:
            bucket.popleft()
        if len(bucket) >= limit:
            return False
        bucket.append(now)
        return True


default_rate_limiter = PerProcessRateLimiter()


def get_client_ip(request: Request, trusted_proxy: bool | None = None) -> str:
    """Extract client IP; only trust X-Forwarded-For when TRUSTED_PROXY=true."""
    use_proxy = settings.trusted_proxy if trusted_proxy is None else trusted_proxy
    if use_proxy:
        xff = request.headers.get("x-forwarded-for", "").strip()
        if xff:
            return xff.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


def rate_limit_exceeded_response() -> JSONResponse:
    return JSONResponse(
        status_code=429,
        content={
            "error": {
                "code": "rate_limited",
                "message": "Too many requests. Please wait a minute and try again.",
            }
        },
    )
