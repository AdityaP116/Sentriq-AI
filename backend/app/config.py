from pathlib import Path
import json
from typing import Annotated, Any

from pydantic import Field, field_validator, model_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict

_ENV_PATH = Path(__file__).resolve().parent.parent / ".env"

VERDICT_SAFE = "likely_safe"
VERDICT_SUSPICIOUS = "suspicious"
VERDICT_HIGH_RISK = "high_risk"

VERDICT_LABELS: dict[str, str] = {
    VERDICT_SAFE: "Likely Safe",
    VERDICT_SUSPICIOUS: "Suspicious",
    VERDICT_HIGH_RISK: "High Risk",
}


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""

    model_config = SettingsConfigDict(
        env_file=str(_ENV_PATH),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    environment: str = "development"
    product_name: str = "Sentriq-AI"
    gemini_api_key: str = ""
    gemini_model: str = "gemini-2.5-flash"
    gemini_fallback_models: str = ""
    google_safe_browsing_key: str = ""
    virustotal_key: str = ""
    rdap_base_url: str = "https://rdap.org/domain"
    database_url: str = "sqlite:///./scamshield.db"
    allowed_origins: Annotated[list[str], NoDecode] = Field(
        default_factory=lambda: ["http://localhost:3000", "http://127.0.0.1:3000"]
    )
    rate_limit_per_min: int = 30
    trusted_proxy: bool = False
    analyze_deadline_seconds: float = 20.0
    fusion_weights: dict[str, float] = Field(
        default_factory=lambda: {"rules": 0.30, "url": 0.25, "llm": 0.30, "ml": 0.15}
    )
    store_raw_input: bool = False
    app_debug: bool = False

    @field_validator("allowed_origins", mode="before")
    @classmethod
    def parse_allowed_origins(cls, v: Any) -> Any:
        if isinstance(v, str):
            stripped = v.strip()
            if not stripped:
                return []
            if stripped.startswith("["):
                return json.loads(stripped)
            return [item.strip() for item in stripped.split(",") if item.strip()]
        return v

    @model_validator(mode="after")
    def validate_production_settings(self) -> "Settings":
        cleaned_origins: list[str] = []
        for origin in self.allowed_origins:
            item = origin.strip().rstrip("/")
            if not item:
                continue
            if item == "*":
                raise ValueError("Wildcard CORS origin '*' is not permitted.")
            if not (item.startswith("https://") or item.startswith("http://")):
                raise ValueError(f"Invalid CORS origin '{origin}': must start with http:// or https://")
            cleaned_origins.append(item)
        self.allowed_origins = cleaned_origins

        if self.environment.lower() == "production":
            if not self.allowed_origins:
                raise ValueError("ALLOWED_ORIGINS must contain at least one explicit origin in production.")
            if self.app_debug:
                raise ValueError("APP_DEBUG must be false in production.")

        if self.gemini_api_key.strip() and not self.gemini_model.strip():
            raise ValueError("GEMINI_MODEL must be set when GEMINI_API_KEY is configured.")

        return self


settings = Settings()
