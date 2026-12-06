import pytest
from fastapi.testclient import TestClient

from app.core.rate_limiter import PerProcessRateLimiter, default_rate_limiter
from app.main import app


def test_rate_limiter_under_over_and_window_reset() -> None:
    now = [100.0]
    limiter = PerProcessRateLimiter(limit_per_min=2, window_seconds=60.0, clock=lambda: now[0])

    assert limiter.allow("1.2.3.4") is True
    assert limiter.allow("1.2.3.4") is True
    assert limiter.allow("1.2.3.4") is False

    now[0] += 61.0
    assert limiter.allow("1.2.3.4") is True


def test_rate_limiter_evicts_stale_ip_entries() -> None:
    now = [100.0]
    limiter = PerProcessRateLimiter(limit_per_min=2, window_seconds=60.0, clock=lambda: now[0])
    assert limiter.allow("10.0.0.1") is True
    assert limiter.allow("10.0.0.2") is True
    assert len(limiter._hits) == 2

    now[0] += 61.0
    assert limiter.allow("10.0.0.3") is True
    assert "10.0.0.1" not in limiter._hits
    assert "10.0.0.2" not in limiter._hits
    assert list(limiter._hits.keys()) == ["10.0.0.3"]


def test_rate_limit_middleware_429_and_proxy_header(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    default_rate_limiter.reset()
    monkeypatch.setattr("app.config.settings.rate_limit_per_min", 1)
    monkeypatch.setattr("app.config.settings.trusted_proxy", False)

    async def mock_llm_down(*args, **kwargs):
        return None, True

    monkeypatch.setattr("app.api.routes_analyze.analyze_with_llm", mock_llm_down)
    client = TestClient(app)

    r1 = client.post(
        "/api/v1/analyze",
        json={"content": "hello world"},
        headers={"X-Forwarded-For": "9.9.9.9"},
    )
    assert r1.status_code == 200

    # Different X-Forwarded-For is ignored when TRUSTED_PROXY=false -> same client IP -> 429
    r2 = client.post(
        "/api/v1/analyze",
        json={"content": "hello world"},
        headers={"X-Forwarded-For": "8.8.8.8"},
    )
    assert r2.status_code == 429
    assert r2.json()["error"]["code"] == "rate_limited"

    # When TRUSTED_PROXY=true, a new X-Forwarded-For IP gets its own bucket
    monkeypatch.setattr("app.config.settings.trusted_proxy", True)
    r3 = client.post(
        "/api/v1/analyze",
        json={"content": "hello world"},
        headers={"X-Forwarded-For": "7.7.7.7"},
    )
    assert r3.status_code == 200
    default_rate_limiter.reset()


@pytest.mark.parametrize(
    "origin",
    ["http://localhost:3000", "http://127.0.0.1:3000"],
)
def test_cors_preflight_allows_localhost_and_127(origin: str) -> None:
    from fastapi import FastAPI
    from fastapi.middleware.cors import CORSMiddleware
    from app.config import Settings

    default_settings = Settings(_env_file=None)
    test_app = FastAPI()
    test_app.add_middleware(
        CORSMiddleware,
        allow_origins=default_settings.allowed_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @test_app.post("/api/v1/analyze")
    async def _stub():
        return {"ok": True}

    client = TestClient(test_app)
    resp = client.options(
        "/api/v1/analyze",
        headers={
            "Origin": origin,
            "Access-Control-Request-Method": "POST",
        },
    )
    assert resp.status_code == 200
    assert resp.headers.get("access-control-allow-origin") == origin
