# Sentriq-AI (AI Scam Shield)

Detect, explain, and prevent digital scams across SMS, WhatsApp messages, and suspicious links.

## Architecture
- **Backend (`backend/`)**: Python 3.11+, FastAPI, Pydantic v2, rule engine (English + Hinglish lexicons), SSRF-guarded URL analyzer (IP pinning, RDAP, Google Safe Browsing, typosquatting), Gemini LLM reasoner with verbatim span validation, and weighted score fusion.
- **Frontend (`frontend/`)**: Next.js (App Router), TypeScript, Tailwind CSS, nonce-based Content Security Policy, WCAG AA light/dark themes, and recorded demo mode.

## Environment Variables
Never commit `.env` or `.env.local`. See `backend/.env.example` and `frontend/.env.example`.

- **Backend (`backend/.env`)**:
  - `GEMINI_API_KEY`
  - `GEMINI_MODEL`
  - `GEMINI_FALLBACK_MODELS`
  - `GOOGLE_SAFE_BROWSING_KEY`
  - `VIRUSTOTAL_KEY`
  - `RDAP_BASE_URL`
  - `ALLOWED_ORIGINS`
  - `RATE_LIMIT_PER_MIN`
  - `TRUSTED_PROXY`
  - `ANALYZE_DEADLINE_SECONDS`
  - `FUSION_WEIGHTS`
  - `STORE_RAW_INPUT`
  - `APP_DEBUG`
- **Frontend (`frontend/.env.local`)**:
  - `NEXT_PUBLIC_API_BASE`

## Local Setup & Run

### Backend
```powershell
cd backend
pip install -r requirements.txt
copy .env.example .env
python -m uvicorn app.main:app --reload --port 8000
```

### Frontend
```powershell
cd frontend
npm install
copy .env.example .env.local
npm run dev
```

Open `http://localhost:3000`.

## Tests, Lint, and Smoke Checks

### Backend
```powershell
cd backend
python -m ruff check app/ scripts/
python -m pytest -v
python scripts/smoke_live.py --verbose
```

### Frontend
```powershell
cd frontend
npm test
npm run typecheck
npm run lint
npm run build
npm run test:e2e
```

## Deployment
- **Backend (Render / Railway)**: Deploy `backend/` with `uvicorn app.main:app --host 0.0.0.0 --port $PORT`. Set `ALLOWED_ORIGINS` to your exact production frontend origin (e.g. `["https://sentriq-ai.vercel.app"]`).
- **Frontend (Vercel)**: Deploy `frontend/` with `NEXT_PUBLIC_API_BASE` pointing to your deployed backend URL.
- **Post-deploy smoke check**:
  ```powershell
  python scripts/smoke_deployed.py --backend-url https://<backend-url> --frontend-url https://<frontend-url>
  ```
