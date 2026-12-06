# AI Scam Shield: Product Requirements Document (PRD)

| Field | Value |
|---|---|
| Product | AI Scam Shield |
| Tagline | Detect, Explain & Prevent Digital Scams |
| Version | 1.0 (Hackathon MVP) |
| Date | 06 Dec 2026 |
| Build window | 48 hours |
| Primary market | India (English, Hindi, Marathi, Hinglish) |

---

## 1. Problem Statement

Build an AI-powered solution that can identify and assess digital scams such as phishing messages, fraudulent websites, fake offers, suspicious emails and social-engineering attempts. The solution must **explain why content appears risky** and help users **make safer decisions** through clear, actionable guidance.

Scams exploit people at the moment of decision. Existing tools usually give only a binary verdict ("spam / not spam") with no reasoning, so users neither trust the result nor learn to spot scams themselves. In India, scams are often delivered in regional languages or Hinglish, over SMS, WhatsApp, email and QR codes, which most tools handle poorly.

## 2. Vision and Goals

**Vision:** a single "Is this a scam?" check that works in the moment of decision, explains itself in plain language, and makes users harder to scam over time.

**Goals**
1. Accurately classify input as Safe, Suspicious or High Risk.
2. Explain the verdict by highlighting the exact red flags and the psychological tactic used.
3. Tell the user exactly what to do next, including how to report.
4. Educate: every check leaves the user a little more scam-aware.
5. Handle Indian-context scams and multilingual input.

**Non-goals (MVP)**
- Blocking messages at OS or carrier level.
- Real-time call interception.
- Guaranteeing 100% detection. The product advises; the user decides.
- Storing personal message content beyond the user's session unless they opt in.

## 3. Target Users and Personas

| Persona | Description | Key need |
|---|---|---|
| **Everyday user (Riya, 22)** | Student or young professional who gets fake internship, KYC and prize messages | Quick verdict she can trust and understand |
| **Parent or elder (Mr. Sharma, 62)** | Low digital literacy, high exposure to bank/KYC/digital-arrest scams | Large text, simple language, voice readout, clear "do / don't" |
| **Small business owner (Anil, 40)** | Receives fake invoices, payment-request and UPI fraud | Fast check on payment requests and links |
| **Community helper** | Volunteer or family member who checks messages for others | Shareable result and awareness material |

## 4. User Stories

| ID | As a... | I want to... | So that... | Priority |
|---|---|---|---|---|
| US-1 | user | paste a message and get a risk verdict | I know whether to trust it | P0 |
| US-2 | user | paste a URL and get a safety assessment | I avoid fake websites | P0 |
| US-3 | user | see which exact words or URL parts are suspicious | I understand why it was flagged | P0 |
| US-4 | user | get clear next steps | I know what to do right now | P0 |
| US-5 | user | upload a screenshot | I can check messages from apps without retyping | P1 |
| US-6 | user | upload an .eml / paste email headers | I can check suspicious emails | P1 |
| US-7 | Hindi/Marathi/Hinglish speaker | submit content in my language and read results in it | I can understand the output | P1 |
| US-8 | user | see the scam type and tactic used | I learn to recognise it later | P1 |
| US-9 | victim or near-victim | generate a pre-filled complaint summary | I can report quickly | P1 |
| US-10 | elder | switch to a simple large-text mode with voice readout | I can use it on my own | P2 |
| US-11 | user | take a short quiz or read a tip after a check | I become scam-aware | P2 |
| US-12 | user | give feedback "was this correct?" | the system improves | P2 |
| US-13 | user | scan a QR code image | I avoid malicious payment QR codes | P2 |

## 5. Scope

### 5.1 MVP (must ship in 48 hrs)
- Text analysis (SMS, WhatsApp, email body)
- URL analysis (domain age, typosquatting, reputation, redirect chain, HTTPS)
- Rule engine plus LLM reasoner plus score fusion
- Result screen: verdict, score, scam type, highlighted red flags, tactics, action cards
- Feedback button
- 5 to 6 curated demo samples

### 5.2 Stretch
- Screenshot OCR (Gemini Vision)
- Hindi / Marathi / Hinglish UI and detection
- Baseline ML classifier (TF-IDF + Logistic Regression)
- Complaint report generator
- Awareness tip and quiz
- Family mode (large text, voice readout)

### 5.3 Roadmap (pitch slide only)
- Browser extension
- WhatsApp / Telegram bot
- QR scanner
- Community scam-pattern feed

## 6. Functional Requirements (summary)

Detailed requirements are in the SRS. Summary:

1. **Input:** text, URL, screenshot, .eml, QR image.
2. **Analysis:** heuristics, URL intelligence, ML probability, LLM reasoning.
3. **Scoring:** weighted, explainable fusion into 0 to 100 and a verdict band.
4. **Explanation:** red flags with exact text spans, scam type, tactics, plain-language summary.
5. **Guidance:** ordered action list, "what a legitimate version looks like", reporting links.
6. **Education:** tip and quiz after each result.
7. **Feedback loop:** user-labelled correctness stored for evaluation.

## 7. Scam Taxonomy

| Code | Type | Typical signals |
|---|---|---|
| `phishing_generic` | Generic phishing | Link plus credential request |
| `bank_kyc_phishing` | Bank / KYC impersonation | "KYC expired", "account blocked", fake bank domain |
| `upi_payment_fraud` | UPI / payment request fraud | "Enter PIN to receive money", collect requests |
| `fake_job_internship` | Fake job / internship | Registration or training fee, WhatsApp-only HR, no company domain |
| `lottery_prize` | Lottery / prize / reward | "You won", claim fee |
| `utility_disconnection` | Electricity / gas / telecom disconnection | "Power cut tonight", call this number |
| `tech_support` | Tech support | "Virus detected", remote-access tool |
| `investment_crypto` | Investment / crypto / trading | Guaranteed returns, group invites |
| `romance_sextortion` | Romance / sextortion | Rapid intimacy, money requests, threats |
| `digital_arrest` | Digital arrest / fake authority | Police/CBI/customs claims, video-call "custody" |
| `delivery_courier` | Courier / parcel scam | "Parcel held", customs fee |
| `fake_ecommerce` | Fake shopping site | Too-good prices, no contact info, new domain |
| `unknown_suspicious` | Suspicious, unclassified | Multiple weak signals |
| `safe` | No scam indicators | None or only benign signals |

## 8. Psychological Tactics Detected

`urgency`, `fear`, `authority_impersonation`, `greed`, `scarcity`, `trust_exploitation`, `curiosity`, `isolation` (for example "don't tell anyone"), `sunk_cost`.

## 9. User Experience

### 9.1 Primary flow
1. User lands on a single input screen with tabs: **Text / URL / Screenshot / Email**.
2. User submits. A progress indicator shows the stages (reading, checking links, reasoning).
3. Result screen shows:
   1. Verdict badge and score (for example 🔴 High Risk, 92/100)
   2. Scam type
   3. Original content with **highlighted red flags** (hover or tap shows the reason)
   4. Psychological tactics
   5. **What to do now** action cards
   6. **What a legitimate version looks like**
   7. Report button (complaint summary) and share button
   8. Awareness tip and "Was this correct?" feedback

### 9.2 Verdict bands

| Score | Verdict | Colour | Guidance tone |
|---|---|---|---|
| 0 to 34 | Likely Safe | Green | "No major red flags, but stay cautious" |
| 35 to 69 | Suspicious | Amber | "Verify through an official channel before acting" |
| 70 to 100 | High Risk | Red | "Do not engage. Here is what to do." |

### 9.3 Family mode
Large text, high contrast, single-sentence verdict, big "Do / Don't" icons, optional voice readout in the selected language.

### 9.4 Design principles
- Plain language, no jargon.
- Never shame the user.
- Always show *why*.
- Always show *what next*.
- Mobile-first.

## 10. Success Metrics

| Metric | Target (MVP) |
|---|---|
| Detection recall on test set (scam class) | ≥ 90% |
| Precision on test set | ≥ 85% |
| False-positive rate on legitimate messages | ≤ 10% |
| Time-to-verdict, text | ≤ 5 s (p95) |
| Time-to-verdict, URL | ≤ 8 s (p95) |
| Red-flag explanation rated "helpful" in demo feedback | ≥ 80% |
| Languages supported | English plus Hinglish (MVP); Hindi and Marathi (stretch) |

**Evaluation set:** 100 to 200 labelled samples (about 50% scam, 50% legitimate), including Hinglish and real-looking Indian scam templates.

## 11. Risks and Mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| False positives on legitimate bank or OTP messages | User distrust | Allow-list of known sender patterns, "Suspicious" band with soft wording, feedback loop |
| LLM hallucinated explanations | Misleading advice | Structured JSON output, ground flags in extracted spans, validate spans exist in the input |
| Malicious URL harms the server | Security | Never open URLs directly; use API lookups or an isolated, time-limited fetcher with SSRF protection |
| API rate limits and latency | Poor demo | Caching, timeouts, fallback to rules plus ML if the LLM fails |
| Privacy of pasted content | Trust | No storage by default, redact PII before logging, clear privacy note |
| Prompt injection inside scam text | Model manipulated | Treat input as data, delimiters, system instructions fixed, output schema validation |
| Over-reliance on the tool | Harm if tool is wrong | Disclaimer: advisory only; encourage official-channel verification |

## 12. Dependencies

- Gemini API (reasoning and vision)
- Google Safe Browsing API, optionally VirusTotal and PhishTank
- WHOIS / RDAP data source
- Tesseract (fallback OCR), pyzbar (QR)
- Public datasets: SMS Spam Collection, Phishing Email datasets, curated Indian scam samples

## 13. Milestones (48-hour plan)

| Hours | Deliverable |
|---|---|
| 0 to 8 | FastAPI skeleton, `/analyze/text`, rule engine, LLM prompt and JSON schema |
| 8 to 18 | URL analysis module, reputation lookups, score fusion |
| 18 to 30 | Frontend with highlighted red flags and action cards, OCR for screenshots |
| 30 to 40 | Baseline ML model, multilingual testing, feedback endpoint, evaluation run |
| 40 to 48 | Demo script, curated samples, metrics slide, pitch deck, deployment |

## 14. Demo Script

1. Fake electricity-bill disconnection SMS → High Risk, urgency plus fake authority.
2. Fake internship offer asking for a registration fee → High Risk, greed plus trust exploitation.
3. Typosquatted bank URL → High Risk with domain-age and brand-similarity evidence.
4. Screenshot of a QR payment scam → flagged "enter PIN to receive money" pattern.
5. A genuine bank transaction alert → Likely Safe, showing low false positives.
6. End on the awareness tip and the pre-filled complaint report.

## 15. Pitch Angles

- Acts *in* the moment of decision, not after the loss.
- Explains, so users learn. Most tools only give a verdict.
- Built for India: regional languages, UPI, KYC, digital-arrest scams, local reporting channels.
- Measurable: recall, precision, time-to-verdict, user helpfulness rating.

## 16. Open Questions

- Which reporting channels to hard-link (national cybercrime portal and the 1930 helpline are the primary candidates)? Verify current details before launch.
- Should history be stored for logged-in users in the MVP, or session-only?
- Which regional languages beyond Hindi and Marathi matter for the target judges or users?
