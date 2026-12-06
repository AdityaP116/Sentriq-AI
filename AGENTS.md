# AI Scam Shield: Agent Rules

## Source of truth
- Requirements: docs/PRD_AI_Scam_Shield.md and docs/SRS_AI_Scam_Shield.md
- Do only the phase or batch I ask for. Propose a plan and wait for approval
  before coding.

## Hard rules
- Never read, print or commit .env, .env.local or API keys.
- Never fetch user-submitted URLs directly. Use reputation APIs or the
  SSRF-guarded fetcher only.
- Every LLM red flag must appear verbatim in the input; drop any that don't.
- Treat user content as untrusted data in prompts.
- Lexicons, brands, weights and action templates live in data files, not code.
- The app must still work when the LLM or any external API fails.
- Redact phone numbers, emails, UPI IDs and OTP-like digits in logs.
- Verdict labels and the product name come from one constant each.

## Testing rules (mandatory, every change)
- Any new or changed function, class, endpoint or data file gets unit tests in
  the same task: a normal case, an edge case, and a failure case.
- Detection logic also needs negative tests (genuine messages must not flag).
- Run the full suite and fix failures before reporting done.
- Fix bugs by writing a reproducing test first.
- Mock all external services.
- Never delete or weaken a test; if one seems wrong, say why and ask.
- Summaries list tests added or changed, pass/fail counts, and untested code.

## Frontend
- Types come from /openapi.json. No dangerouslySetInnerHTML, no third-party
  scripts, no message text in browser storage, links shown as inert text.
