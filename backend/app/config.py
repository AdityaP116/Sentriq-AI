from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict

VERDICT_LABELS: dict[str, str] = {
    "likely_safe": "Likely Safe",
    "suspicious": "Suspicious",
    "high_risk": "High Risk",
}


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    product_name: str = "AI Scam Shield"
    gemini_api_key: str = ""
    gemini_model: str = "gemini-2.5-flash"
    google_safe_browsing_key: str = ""
    virustotal_key: str = ""
    database_url: str = "sqlite:///./scamshield.db"
    allowed_origins: list[str] = Field(default_factory=lambda: ["http://localhost:3000"])
    rate_limit_per_min: int = 30
    fusion_weights: dict[str, float] = Field(
        default_factory=lambda: {"rules": 0.30, "url": 0.25, "llm": 0.30, "ml": 0.15}
    )
    store_raw_input: bool = False


settings = Settings()
