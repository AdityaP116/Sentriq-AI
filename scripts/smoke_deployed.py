"""Post-deploy smoke script for Sentriq-AI backend and frontend URLs."""

import argparse
import sys

import httpx


def main() -> int:
    parser = argparse.ArgumentParser(description="Post-deploy smoke check")
    parser.add_argument("--backend-url", required=True, help="Deployed FastAPI base URL")
    parser.add_argument("--frontend-url", required=False, help="Deployed Next.js URL")
    args = parser.parse_args()

    backend = args.backend_url.rstrip("/")
    failures = 0

    with httpx.Client(timeout=25.0) as client:
        r_health = client.get(f"{backend}/api/v1/health")
        if r_health.status_code == 200 and r_health.json().get("status") == "ok":
            print(f"[PASS] /api/v1/health -> 200")
        else:
            print(f"[FAIL] /api/v1/health -> {r_health.status_code}")
            failures += 1

        r_analyze = client.post(
            f"{backend}/api/v1/analyze",
            json={
                "input_type": "text",
                "content": "Your HDFC account will be blocked within 24 hours. Share OTP now.",
                "output_language": "en",
            },
        )
        if r_analyze.status_code == 200:
            body = r_analyze.json()
            print(
                f"[PASS] /api/v1/analyze -> 200 verdict={body.get('verdict')} "
                f"score={body.get('risk_score')} degraded={body.get('degraded')}"
            )
        else:
            print(f"[FAIL] /api/v1/analyze -> {r_analyze.status_code}")
            failures += 1

        if args.frontend_url:
            r_fe = client.get(args.frontend_url.rstrip("/") + "/")
            if r_fe.status_code == 200:
                print(f"[PASS] frontend / -> 200")
            else:
                print(f"[FAIL] frontend / -> {r_fe.status_code}")
                failures += 1

    return 1 if failures else 0


if __name__ == "__main__":
    raise SystemExit(main())
