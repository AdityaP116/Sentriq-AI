from typing import Literal
from pydantic import BaseModel, Field, field_validator

ScamType = Literal[
    "phishing_generic",
    "bank_kyc_phishing",
    "upi_payment_fraud",
    "fake_job_internship",
    "lottery_prize",
    "utility_disconnection",
    "tech_support",
    "investment_crypto",
    "romance_sextortion",
    "digital_arrest",
    "delivery_courier",
    "fake_ecommerce",
    "unknown_suspicious",
    "safe",
]

Tactic = Literal[
    "urgency",
    "fear",
    "authority_impersonation",
    "greed",
    "scarcity",
    "trust_exploitation",
    "curiosity",
    "isolation",
    "sunk_cost",
]

Verdict = Literal["likely_safe", "suspicious", "high_risk"]
Severity = Literal["low", "medium", "high"]
InputType = Literal["text", "url", "email", "image"]
OutputLanguage = Literal["en", "hi", "mr"]


class AnalyzeRequest(BaseModel):
    """Request payload for POST /api/v1/analyze."""

    input_type: InputType = "text"
    content: str = Field(..., min_length=1, max_length=5000)
    output_language: OutputLanguage = "en"
    family_mode: bool = False

    @field_validator("content")
    @classmethod
    def content_must_not_be_blank(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("content must not be empty or whitespace-only")
        return v


class RedFlag(BaseModel):
    """A specific span of input that contributed to risk."""

    source: Literal["rule", "url", "llm"]
    text: str
    span: tuple[int, int]
    reason: str
    tactic: Tactic | None = None
    severity: Severity = "medium"


class UrlParts(BaseModel):
    subdomain: str = ""
    domain: str = ""
    tld: str = ""


class UrlFinding(BaseModel):
    signal_id: str
    part: Literal["scheme", "subdomain", "domain", "tld", "path", "query"]
    value: str
    reason: str
    severity: Severity


class UrlAnalysis(BaseModel):
    original: str
    normalized: str
    parts: UrlParts
    findings: list[UrlFinding] = Field(default_factory=list)
    reputation: dict[str, str | None] = Field(default_factory=dict)


class ScoreBreakdown(BaseModel):
    rules: float | None = None
    url: float | None = None
    llm: float | None = None
    ml: float | None = None
    overrides: list[str] = Field(default_factory=list)


class QuizItem(BaseModel):
    q: str
    options: list[str]
    answer: int = Field(ge=0)
    explain: str


class AnalyzeResponse(BaseModel):
    """Response payload for POST /api/v1/analyze."""

    analysis_id: str
    degraded: bool = False
    degraded_reason: str | None = None
    input_language: str = "en"
    risk_score: int = Field(ge=0, le=100)
    verdict: Verdict
    confidence: float = Field(ge=0.0, le=1.0)
    scam_type: ScamType
    summary: str
    tactics: list[Tactic] = Field(default_factory=list)
    red_flags: list[RedFlag] = Field(default_factory=list)
    urls: list[UrlAnalysis] = Field(default_factory=list)
    score_breakdown: ScoreBreakdown
    recommended_actions: list[str] = Field(default_factory=list)
    legit_version: str = ""
    tip: str = ""
    quiz: list[QuizItem] = Field(default_factory=list)
    disclaimer: str = "Advisory only. Verify through official channels."


class HealthResponse(BaseModel):
    status: str = "ok"
    components: dict[str, str] = Field(default_factory=dict)


class ErrorDetail(BaseModel):
    code: str
    message: str


class ErrorResponse(BaseModel):
    error: ErrorDetail


class LLMFlag(BaseModel):
    """Red flag returned by the LLM; text must appear verbatim in input."""

    text: str
    reason: str
    tactic: Tactic | None = None


class LLMResult(BaseModel):
    """Structured JSON output expected from the LLM reasoner (SRS 7.3)."""

    risk_score: int = Field(ge=0, le=100)
    scam_type: ScamType
    tactics: list[Tactic]
    red_flags: list[LLMFlag]
    summary: str
    legit_version: str
    recommended_actions: list[str]
    confidence: float = Field(ge=0.0, le=1.0)


class RuleHit(BaseModel):
    """Internal representation of a rule engine match (FR-RU-8)."""

    rule_id: str
    span_start: int
    span_end: int
    text: str
    reason: str
    tactic: Tactic
    weight: float = Field(ge=0.0, le=1.0)


class ExtractedEntities(BaseModel):
    """Entities extracted from normalized input text (FR-EX-1)."""

    urls: list[str] = Field(default_factory=list)
    phones: list[str] = Field(default_factory=list)
    emails: list[str] = Field(default_factory=list)
    upi_ids: list[str] = Field(default_factory=list)
    amounts: list[str] = Field(default_factory=list)
    brands: list[str] = Field(default_factory=list)
