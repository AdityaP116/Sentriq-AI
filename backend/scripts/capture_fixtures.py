"""Capture real API responses into frontend/fixtures/ for Part C contract tests."""

import argparse
import json
from pathlib import Path
from typing import Any

import httpx

BASE_URL = "http://127.0.0.1:8000/api/v1"
FIXTURES_DIR = Path(__file__).resolve().parents[2] / "frontend" / "fixtures"

EMOJI_DEVANAGARI_ZW_TEXT = (
    "🚨 आपका HDFC a\u200bccount 24 hours में blocked होगा, share OTP now!"
)


def _save_fixture(name: str, status: int, body: Any) -> None:
    FIXTURES_DIR.mkdir(parents=True, exist_ok=True)
    out_path = FIXTURES_DIR / f"{name}.json"
    payload = {"_status": status, "body": body}
    out_path.write_text(
        json.dumps(payload, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    print(f"Saved {out_path.name} (HTTP {status})")


def _print_span_checks(label: str, original_text: str, body: dict[str, Any]) -> None:
    flags = body.get("red_flags") or []
    for idx, flag in enumerate(flags):
        span = flag.get("span", [0, 0])
        start, end = int(span[0]), int(span[1])
        sliced = original_text[start:end]
        status = "MATCH" if sliced == flag.get("text") else "NO_MATCH"
        print(
            f"  [{label}] flag[{idx}] {status}: span={span} "
            f"flag_text={flag.get('text')!r} slice={sliced!r}"
        )


def main() -> int:
    parser = argparse.ArgumentParser(description="Capture real backend fixtures")
    parser.add_argument("--base-url", default=BASE_URL)
    parser.add_argument(
        "--degraded-only",
        action="store_true",
        help="Capture only degraded.json (run when GEMINI_API_KEY is unset)",
    )
    args = parser.parse_args()

    with httpx.Client(base_url=args.base_url, timeout=30.0) as client:
        if args.degraded_only:
            text = "Your HDFC account will be blocked within 24 hours. Share OTP now."
            r = client.post(
                "/analyze",
                json={"input_type": "text", "content": text, "output_language": "en"},
            )
            body = r.json()
            _save_fixture("degraded", r.status_code, body)
            _print_span_checks("degraded", text, body)
            return 0

        # 1-6: Six samples
        samples = client.get("/samples").json()
        for sample in samples:
            r = client.post(
                "/analyze",
                json={
                    "input_type": "text",
                    "content": sample["text"],
                    "output_language": "en",
                },
            )
            body = r.json()
            _save_fixture(f"sample_{sample['id']}", r.status_code, body)
            _print_span_checks(sample["id"], sample["text"], body)

        # 7: URL-only
        r_url = client.post(
            "/analyze",
            json={
                "input_type": "url",
                "content": "hdfc-kyc.xyz",
                "output_language": "en",
            },
        )
        _save_fixture("url_only", r_url.status_code, r_url.json())

        # 8: Blocked URL
        r_blk = client.post(
            "/analyze",
            json={
                "input_type": "url",
                "content": "http://127.0.0.1/admin",
                "output_language": "en",
            },
        )
        _save_fixture("blocked_url", r_blk.status_code, r_blk.json())

        # 9: Emoji + Devanagari + zero-width char
        r_zw = client.post(
            "/analyze",
            json={
                "input_type": "text",
                "content": EMOJI_DEVANAGARI_ZW_TEXT,
                "output_language": "en",
            },
        )
        body_zw = r_zw.json()
        _save_fixture("emoji_devanagari_zw", r_zw.status_code, body_zw)
        _print_span_checks("emoji_devanagari_zw", EMOJI_DEVANAGARI_ZW_TEXT, body_zw)

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
