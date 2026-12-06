from pathlib import Path

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict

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

    product_name: str = "Sentriq-AI"
    gemini_api_key: str = ""
    gemini_model: str = "gemini-3.8-flash"
    gemini_fallback_models: str = ""
    google_safe_browsing_key: str = ""
    virustotal_key: str = ""
    rdap_base_url: str = "https://rdap.org/domain"
    database_url: str = "sqlite:///./scamshield.db"
    allowed_origins: list[str] = Field(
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


settings = Settings()
