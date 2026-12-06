import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import type { RedFlag } from "@/lib/api/client";
import { buildHighlightedSegments, sliceByCodePointSpan } from "./spans";

describe("spans (code-point to UTF-16 conversion)", () => {
  it("matches real backend fixture with emoji, Devanagari, and zero-width char", () => {
    const fixturePath = path.resolve(
      process.cwd(),
      "fixtures",
      "emoji_devanagari_zw.json"
    );
    const fixture = JSON.parse(fs.readFileSync(fixturePath, "utf-8"));
    const original =
      "🚨 आपका HDFC a\u200bccount 24 hours में blocked होगा, share OTP now!";

    const flag = fixture.body.red_flags[0] as RedFlag;
    const sliced = sliceByCodePointSpan(original, flag.span);
    expect(sliced.text).toBe(flag.text);
    expect(sliced.text).toBe("share OTP");

    const segments = buildHighlightedSegments(original, [flag]);
    const joined = segments.map((s) => s.text).join("");
    expect(joined).toBe(original);
    expect(segments.some((s) => s.flag && s.text === "share OTP")).toBe(true);
  });

  it("handles overlapping and adjacent spans without duplicating text", () => {
    const text = "Your account will be blocked now";
    const flags: RedFlag[] = [
      {
        source: "rule",
        text: "account will be",
        span: [5, 20],
        reason: "First",
        tactic: "fear",
        severity: "high",
      },
      {
        source: "llm",
        text: "will be blocked",
        span: [13, 28],
        reason: "Second",
        tactic: "urgency",
        severity: "medium",
      },
      {
        source: "rule",
        text: "now",
        span: [29, 32],
        reason: "Third",
        tactic: "urgency",
        severity: "low",
      },
    ];

    const segments = buildHighlightedSegments(text, flags);
    expect(segments.map((s) => s.text).join("")).toBe(text);
    const highlighted = segments.filter((s) => s.flag !== null);
    expect(highlighted.length).toBe(3);
    expect(highlighted[0].warningNumber).toBe(1);
    expect(highlighted[1].warningNumber).toBe(2);
    expect(highlighted[2].warningNumber).toBe(3);
  });
});
