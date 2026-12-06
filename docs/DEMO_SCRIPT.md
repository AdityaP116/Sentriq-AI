# Sentriq-AI — 3-Minute Demo Script

## Setup Before Demo
1. Start backend (`cd backend; python -m uvicorn app.main:app --port 8000`) and frontend (`cd frontend; npm run dev`).
2. Open `http://localhost:3000` (or `http://localhost:3000` on a 360px mobile viewport).

## Flow (3 Minutes)
1. **0:00–0:30 — Problem & Promise**:
   - Point to the hero: *"Got a suspicious message? Check it before you act."*
   - Note: no sign-in, links are never opened on the user's device, and every verdict explains **why**.
2. **0:30–1:15 — Sample 1 (Electricity Disconnection SMS)**:
   - Click **Electricity Disconnection SMS** in **Try a sample**.
   - Show **High Risk** badge, score, highlighted phrases (`will be disconnected`, `electricity board`, `tonight`, `Immediately`), and numbered legend. Click a highlight to open the reason popover/sheet.
3. **1:15–1:50 — Sample 3 (KYC Bank Phishing + URL Analysis)**:
   - Click **KYC Bank Phishing**.
   - Show the **Links checked** card with inert domain text (`Do not open`), brand-imitation finding, and ordered **What to do now** actions.
4. **1:50–2:25 — Sample 6 (Genuine Bank Debit Alert)**:
   - Click **Genuine Bank Debit Alert**.
   - Show **Likely Safe** (low false-positive rate on genuine transactional SMS) and that the **"Why it's risky"** section is cleanly omitted.
5. **2:25–3:00 — Honest Guardrails & Wrap**:
   - Mention **What a real message looks like**, the **Awareness tip**, and [docs/LIMITATIONS.md](file:///c:/Users/Admin/Desktop/sentir/Sentriq-AI/docs/LIMITATIONS.md).

## Fallback Plan
- **If Gemini API or network fails**: The backend automatically returns `degraded: true` with rule-engine + URL-analyzer results, and the UI displays *"AI explanation is unavailable right now. Showing rule-based results."*
- **If the backend server is unreachable or waking up**: Click **Open recorded demo** in the offline banner (or on the home screen) to step through all 6 real captured fixtures with **Next** / **Previous**.
