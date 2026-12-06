from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes_analyze import router as analyze_router
from app.config import settings
from app.core.log_redactor import install_log_redaction
from app.core.rate_limiter import (
    default_rate_limiter,
    get_client_ip,
    rate_limit_exceeded_response,
)

install_log_redaction()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    # Re-attach after Uvicorn finishes its own logging dictConfig setup
    install_log_redaction()
    yield


app = FastAPI(
    title=settings.product_name,
    version="1.0.0",
    description="Detect, explain, and prevent digital scams.",
    lifespan=lifespan,
)


@app.middleware("http")
async def rate_limit_middleware(request: Request, call_next):
    if request.url.path.startswith("/api/v1/analyze") and request.method == "POST":
        client_ip = get_client_ip(request)
        if not default_rate_limiter.allow(client_ip):
            return rate_limit_exceeded_response()
    return await call_next(request)


app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins,
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type"],
)

app.include_router(analyze_router, prefix="/api/v1")
