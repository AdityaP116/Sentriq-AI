# AI Scam Shield (Sentriq-AI)

[![CI](https://github.com/AdityaP116/Sentriq-AI/actions/workflows/ci.yml/badge.svg)](https://github.com/AdityaP116/Sentriq-AI/actions/workflows/ci.yml)

**AI Scam Shield** is a full-stack digital scam detection and explanation platform built for Indian and multilingual fraud patterns (English, Hindi, and Marathi). It combines deterministic rule-based lexicons, SSRF-guarded URL and domain analysis, and Gemini-powered explainable reasoning with verbatim red-flag span validation to score suspicious SMS, WhatsApp messages, and links.

- **Live Frontend (Netlify)**: https://sentriqai.netlify.app/
- **Live Backend (Render)**: https://sentriq-ai-i6lu.onrender.com/api/v1/health

---

## Architecture Overview

```
┌─────────────────────────────────────────┐         HTTPS (CORS)         ┌──────────────────────────────────────────────┐
│            Frontend (Next.js 15)        │ ───────────────────────────► │            Backend (FastAPI)                 │
│                                         │                              │                                              │
│ • App Router (Server + Client)          │   GET  /api/v1/health        │ • Input Normalizer & Entity Extractor        │
│ • Nonce-based CSP Middleware            │   GET  /api/v1/samples       │ • Rule Engine (EN + Hinglish Lexicons)       │
│ • Typed OpenAPI Client (openapi.d.ts)   │   POST /api/v1/analyze       │ • SSRF-Guarded URL Analyzer (IP Pin + RDAP)  │
│ • Brand Design System & WCAG AA UI      │ ◄─────────────────────────── │ • Gemini LLM Reasoner + Span Validator       │
│ • SEO (Metadata, Sitemap, JSON-LD)      │                              │ • Weighted Fusion & PII-Redacting Logger     │
└─────────────────────────────────────────┘                              └──────────────────────────────────────────────┘
```

### Key Design Principles
- **Graceful Degradation**: Every external dependency (Gemini API, RDAP) is bounded by timeouts and circuit breakers. If the LLM is unavailable or unconfigured, deterministic rule scoring, URL analysis, and action recommendations continue to operate.
- **Verbatim Evidence Grounding**: LLM-generated red flags are verified against the exact normalized input text via `span_validation.py`; ungrounded claims are dropped.
- **Privacy & Security by Default**:
  - No `dangerouslySetInnerHTML`, no third-party analytics scripts, and no `localStorage`/`sessionStorage` persistence of submitted user messages.
  - User-submitted URLs are rendered as inert text on the frontend and inspected safely on the backend with SSRF protection (`ssrf_guard.py`) and IP pinning.
  - Backend logs pass through `PIIRedactingFilter` (`log_redactor.py`), masking emails, UPI IDs, phone numbers, 4–8 digit OTP-like numbers, and API keys.

---

## Repository Structure

```text
Sentriq-AI/
├── .github/workflows/ci.yml      # GitHub Actions CI (Frontend + Backend checks)
├── netlify.toml                  # Netlify monorepo build & Next.js runtime config
├── render.yaml                   # Render Web Service blueprint for FastAPI backend
├── openapi.json                  # Canonical OpenAPI schema for frontend type generation
├── backend/
│   ├── app/
│   │   ├── api/routes_analyze.py # /api/v1/health, /api/v1/samples, /api/v1/analyze
│   │   ├── core/                 # extractor, rules, url_analyzer, ssrf_guard, llm_reasoner,
│   │   │                         # span_validation, fusion, actions, response_builder,
│   │   │                         # rate_limiter, log_redactor, input_handler
│   │   ├── data/                 # lexicons (en, hinglish), brands, suspicious_tlds,
│   │   │                         # sender_allowlist, actions, samples
│   │   ├── models/schemas.py     # Pydantic v2 request/response contracts
│   │   ├── tests/                # Pytest unit, regression, SSRF, CORS & rate-limit tests
│   │   ├── config.py             # Pydantic Settings with production validation
│   │   └── main.py               # FastAPI app, rate-limit middleware & CORS configuration
│   ├── requirements.txt          # Direct backend dependencies
│   ├── requirements.lock         # Pinned verified dependency versions
│   └── .env.example              # Backend environment variable template
└── frontend/
    ├── e2e/                      # Playwright E2E, CSP, SEO, redirect & axe-core specs
    ├── public/images/            # Branded WebP diagram asset
    ├── src/
    │   ├── app/                  # App Router pages (/, /scanner, /safety-center, /privacy,
    │   │                         # /contact, /api/contact, icon.tsx, robots.ts, sitemap.ts,
    │   │                         # not-found.tsx, opengraph-image.tsx)
    │   ├── components/           # AnalyzeInput, ResultView, RiskMeter, HighlightedText,
    │   │                         # UrlCard, ActionCards, DemoPlayer, SampleList, AppShell, UI
    │   ├── lib/                  # Typed API client, seo helpers, i18n, spans, taxonomy,
    │   │                         # contact-rate-limit, demo-fixtures
    │   └── middleware.ts         # Per-request nonce CSP middleware
    ├── next.config.ts            # Security headers (HSTS, X-Frame-Options, etc.) & redirects
    ├── tailwind.config.ts        # Brand color tokens (#041562, #11468F, #DA1212, #EEEEEE)
    └── .env.example              # Frontend environment variable template
```

---

## API Endpoints

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/v1/health` | Service readiness & component status (`llm`: `configured` / `degraded` / `degraded_no_key`, `ml`: `not_loaded`, `safe_browsing`: `stub`). |
| `GET` | `/api/v1/samples` | Curated scam and safe demo samples from `backend/app/data/samples.json`. |
| `POST` | `/api/v1/analyze` | Runs normalization, entity extraction, rule evaluation, URL analysis, bounded Gemini reasoning, span validation, and weighted fusion. |
| `POST` | `/api/contact` | Next.js Route Handler for contact submissions with server-side validation, sanitization, honeypot, rate limiting, and webhook delivery (returns `503 DELIVERY_NOT_CONFIGURED` if `CONTACT_WEBHOOK_URL` is unset). |

---

## Tech Stack

- **Backend**: Python 3.13+ / 3.14, FastAPI, Uvicorn, Pydantic v2, `pydantic-settings`, `google-genai`, `tldextract`, `rapidfuzz`, `cachetools`, `httpx`, `pytest`, `ruff`.
- **Frontend**: Next.js 15 (App Router), React 19, TypeScript 5.8, Tailwind CSS 3, Lucide React, `openapi-typescript`, Vitest, Testing Library, Playwright, `@axe-core/playwright`.

---

## Environment Variables

Never commit `.env` or `.env.local`. Copy the `.env.example` templates for local development.

### Backend (`backend/.env`)

| Variable | Required | Visibility | Description |
|---|---|---|---|
| `ENVIRONMENT` | Yes | Public | `development` or `production` (enforces non-empty explicit `ALLOWED_ORIGINS` and `APP_DEBUG=false`). |
| `GEMINI_API_KEY` | Recommended | Secret | Google Gemini API key. App degrades gracefully to deterministic rules if omitted. |
| `GEMINI_MODEL` | Yes (if key set) | Public | Default: `gemini-2.5-flash`. |
| `GEMINI_FALLBACK_MODELS` | No | Public | Comma-separated fallback Gemini model IDs. |
| `ALLOWED_ORIGINS` | Yes | Public | JSON array of explicit CORS origins (wildcards `*` are rejected). |
| `TRUSTED_PROXY` | Yes behind proxy | Public | Set `true` behind Render/reverse proxy to read client IP from `X-Forwarded-For`; keep `false` locally. |
| `RATE_LIMIT_PER_MIN` | No | Public | Per-IP sliding-window limit on `POST /api/v1/analyze` (default: `30`). |
| `ANALYZE_DEADLINE_SECONDS` | No | Public | Overall request analysis deadline in seconds (default: `20.0`). |
| `FUSION_WEIGHTS` | No | Public | JSON weights for `rules`, `url`, `llm`, and `ml`. |
| `RDAP_BASE_URL` | No | Public | RDAP endpoint for domain age lookups (default: `https://rdap.org/domain`). |
| `STORE_RAW_INPUT` | No | Public | Raw input persistence flag (default: `false`; no DB persistence is active). |
| `APP_DEBUG` | No | Public | Debug flag (must be `false` in production). |
| `GOOGLE_SAFE_BROWSING_KEY` | No | Secret | Reserved (`safe_browsing` is currently a stub). |
| `VIRUSTOTAL_KEY` | No | Secret | Optional VirusTotal key. |

### Frontend (`frontend/.env.local`)

| Variable | Required | Visibility | Description |
|---|---|---|---|
| `NEXT_PUBLIC_API_BASE` | Yes | Public | Backend API origin (e.g. `http://localhost:8000` locally, `https://<api>.onrender.com` in production). |
| `NEXT_PUBLIC_SITE_URL` | Yes in prod | Public | Canonical production HTTPS origin for metadata, `robots.txt`, and `sitemap.xml` (localhost is ignored for canonicals). |
| `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` | No | Public | Google Search Console verification meta tag token. |
| `CONTACT_WEBHOOK_URL` | No | Secret | Server-side HTTPS webhook URL for `POST /api/contact` delivery. |

---

## Local Development

### 1. Backend
```powershell
cd backend
pip install -r requirements.lock
copy .env.example .env
python -m uvicorn app.main:app --reload --port 8000
```

### 2. Frontend
```powershell
cd frontend
npm ci
copy .env.example .env.local
npm run dev
```

Open `http://localhost:3000`.

---

## Testing & Verification

### Backend
```powershell
cd backend
python -m ruff check app
python -m pytest
```

### Frontend
```powershell
cd frontend
npm run typecheck
npm run lint
npm test
npm run build
npx playwright test --workers=1
```

---

## Production Deployment Architecture

- **Frontend (Netlify)**:
  - Config: [netlify.toml](netlify.toml) (`base = "frontend"`, `command = "npm run build"`, `publish = ".next"`, `@netlify/plugin-nextjs`, Node.js `22`)
  - Live URL: `https://sentriqai.netlify.app`
  - Security Headers: Nonce-based CSP (`middleware.ts`), `Strict-Transport-Security`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`.
- **Backend (Render)**:
  - Blueprint: [render.yaml](render.yaml) (`rootDir: backend`, `PYTHON_VERSION=3.13.5`, `ALLOWED_ORIGINS=["https://sentriqai.netlify.app"]`)
  - Live URL: `https://sentriq-ai-i6lu.onrender.com`
  - Build: `pip install -r requirements.lock`
  - Start: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
  - Health Check: `/api/v1/health`
- **CI/CD**:
  - [.github/workflows/ci.yml](.github/workflows/ci.yml) runs TypeScript, ESLint, Vitest, Next.js build, Ruff, and Pytest on pushes and PRs to `main`.

---

## Known Limitations
- **Google Safe Browsing**: Currently stubbed (`safe_browsing: "stub"` in `/api/v1/health`). URL analysis relies on structural heuristics, brand typosquatting, suspicious TLD checks, SSRF guarding, and RDAP domain age.
- **Rate Limiting**: Implemented in-memory per process (`PerProcessRateLimiter` and `contact-rate-limit.ts`). Multi-instance horizontal scaling would require a shared store such as Redis.
- **Contact Form Delivery**: Requires `CONTACT_WEBHOOK_URL` to be configured; otherwise `/api/contact` returns `503 DELIVERY_NOT_CONFIGURED`.
