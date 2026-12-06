# Sentriq-AI: Known Limitations (MVP)

1. **Public API docs (`F-09`)**: `/docs` and `/openapi.json` are intentionally left public right now so the frontend TypeScript generator (`npm run gen:types`) can read `/openapi.json`. Disable them before production deployment when `APP_DEBUG=false`.
2. **Per-process rate limiting**: `PerProcessRateLimiter` stores request counters in memory per process. Multi-worker deployments require a shared store (such as Redis).
3. **In-memory URL cache & circuit breaker**: `_URL_CACHE` (24 h TTL, max 1,024 entries) and the Gemini circuit breaker are per-process in memory.
4. **Languages**: English (`en`) UI/actions and English + Hinglish rule lexicons are implemented. Hindi (`hi`) and Marathi (`mr`) rule lexicons and localised action templates are not yet built (hidden from the UI selector and listed under Roadmap).
5. **Unimplemented SRS features**: Screenshot OCR (`FR-IN-3`), `.eml` parsing (`FR-IN-4`), QR decoding (`FR-IN-5`), URL shortener expansion (`FR-EX-2`), baseline ML classifier (`FR-ML-1..3`), `POST /api/v1/report/draft`, `POST /api/v1/feedback`, and `eval/` benchmark dataset (`AC-2`).
6. **Frontend UI**: Part A (foundation, API client, CSP, UI primitives) is complete; Parts B–E (input screen, highlighted result screen, demo mode, Playwright/axe) are pending.
