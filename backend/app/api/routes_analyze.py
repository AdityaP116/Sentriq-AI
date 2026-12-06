import uuid
from fastapi import APIRouter

from app.models.schemas import (
    AnalyzeRequest,
    AnalyzeResponse,
    HealthResponse,
    QuizItem,
    RedFlag,
    ScoreBreakdown,
    UrlAnalysis,
    UrlFinding,
    UrlParts,
)

router = APIRouter()


@router.get("/health", response_model=HealthResponse)
async def health() -> HealthResponse:
    """Health check endpoint."""
    return HealthResponse(
        status="ok",
        components={"llm": "stub", "ml": "not_loaded", "safe_browsing": "stub"},
    )


@router.post("/analyze", response_model=AnalyzeResponse)
async def analyze(request: AnalyzeRequest) -> AnalyzeResponse:
    """Stub analysis endpoint returning a fixed schema-valid sample response."""
    return AnalyzeResponse(
        analysis_id=str(uuid.uuid4()),
        degraded=False,
        input_language="en",
        risk_score=92,
        verdict="high_risk",
        confidence=0.88,
        scam_type="bank_kyc_phishing",
        summary=(
            "This message pretends to be your bank and pressures you to update KYC "
            "through a fake link."
        ),
        tactics=["urgency", "authority_impersonation", "fear"],
        red_flags=[
            RedFlag(
                source="rule",
                text="Your account will be blocked in 24 hours",
                span=(12, 52),
                reason="Artificial urgency and threat",
                tactic="urgency",
                severity="high",
            )
        ],
        urls=[
            UrlAnalysis(
                original="http://hdfc-kyc-update.xyz/login",
                normalized="hdfc-kyc-update.xyz",
                parts=UrlParts(subdomain="", domain="hdfc-kyc-update", tld="xyz"),
                findings=[
                    UrlFinding(
                        signal_id="domain_age_lt_30d",
                        part="domain",
                        value="3 days",
                        reason="Domain registered 3 days ago",
                        severity="high",
                    ),
                    UrlFinding(
                        signal_id="brand_typosquat",
                        part="domain",
                        value="hdfc",
                        reason="Imitates HDFC Bank",
                        severity="high",
                    ),
                ],
                reputation={"safe_browsing": "unknown", "virustotal": None},
            )
        ],
        score_breakdown=ScoreBreakdown(
            rules=85,
            url=95,
            llm=94,
            ml=88,
            overrides=["otp_plus_link"],
        ),
        recommended_actions=[
            "Do not click the link",
            "Do not share OTP, PIN or card details",
            "Open your bank's official app or call the number on your card",
            "Report this message",
            "Block the sender",
        ],
        legit_version=(
            "Banks never ask you to update KYC through a link sent by SMS or WhatsApp."
        ),
        tip="Check the domain, not the logo.",
        quiz=[
            QuizItem(
                q="What should you do if an SMS says your bank KYC is expired?",
                options=[
                    "Click the link in the SMS immediately",
                    "Open your bank's official app or visit a branch",
                    "Share your OTP to verify",
                ],
                answer=1,
                explain="Always verify through your bank's official app or website.",
            )
        ],
        disclaimer="Advisory only. Verify through official channels.",
    )
