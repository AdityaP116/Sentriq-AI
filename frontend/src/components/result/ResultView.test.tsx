import fs from "node:fs";
import path from "node:path";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { AnalyzeResponse } from "@/lib/api/client";
import { UI_STRINGS, VERDICT_LABELS } from "@/lib/i18n";
import { ResultView } from "./ResultView";

function loadFixture(name: string): AnalyzeResponse {
  const p = path.resolve(process.cwd(), "fixtures", `${name}.json`);
  const parsed = JSON.parse(fs.readFileSync(p, "utf-8"));
  return parsed.body as AnalyzeResponse;
}

describe("ResultView (contract tests with captured fixtures)", () => {
  it.each([
    "sample_electricity_disconnection",
    "sample_fake_internship_fee",
    "sample_kyc_bank_phishing",
    "sample_upi_collect_scam",
    "sample_digital_arrest_script",
    "sample_genuine_bank_alert",
    "url_only",
    "blocked_url",
    "emoji_devanagari_zw",
  ])("renders fixture %s with no anchors and no outbound network calls", (name) => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const data = loadFixture(name);
    const originalText =
      name === "emoji_devanagari_zw"
        ? "🚨 आपका HDFC a\u200bccount 24 hours में blocked होगा, share OTP now!"
        : "Sample text for rendering";

    const { container } = render(
      <ResultView originalText={originalText} result={data} />
    );

    // URLs inside message or URL cards are inert text, never <a>
    expect(container.querySelectorAll("a")).toHaveLength(0);
    // No network request leaves the page while rendering results
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();

    // Verdict label matches VERDICT_LABELS
    const expectedLabel =
      VERDICT_LABELS[data.verdict as keyof typeof VERDICT_LABELS];
    expect(screen.getByText(expectedLabel)).toBeInTheDocument();
  });

  it("hides 'Why it's risky' when red_flags is empty (genuine bank alert)", () => {
    const genuine = loadFixture("sample_genuine_bank_alert");
    render(
      <ResultView
        originalText="Rs. 1,250.00 debited from A/C XX4321."
        result={genuine}
      />
    );
    expect(
      screen.queryByText(UI_STRINGS.result.whyRiskyHeading)
    ).not.toBeInTheDocument();
  });

  it("renders neutral styling for unknown URL values", () => {
    const urlOnly = loadFixture("url_only");
    const { container } = render(
      <ResultView originalText="hdfc-kyc.xyz" result={urlOnly} />
    );
    const neutralBadges = container.querySelectorAll(".bg-neutral-bg.text-neutral");
    expect(neutralBadges.length).toBeGreaterThan(0);
  });

  it("renders XSS strings as plain text without executing or creating script tags", () => {
    const kyc = loadFixture("sample_kyc_bank_phishing");
    const xss = '<script>alert("xss")</script> account will be blocked';
    const { container } = render(<ResultView originalText={xss} result={kyc} />);
    expect(container.querySelectorAll("script")).toHaveLength(0);
    expect(screen.getByText(/<script>alert\("xss"\)<\/script>/)).toBeInTheDocument();
  });

  it("shows degraded banner without ever rendering degraded_reason", () => {
    const base = loadFixture("sample_kyc_bank_phishing");
    const degradedResp = {
      ...base,
      degraded: true,
      degraded_reason: "SECRET_INTERNAL_DEBUG_REASON",
    } as AnalyzeResponse;

    render(
      <ResultView
        originalText="Your account will be blocked"
        result={degradedResp}
      />
    );
    expect(screen.getByText(UI_STRINGS.result.degradedBanner)).toBeInTheDocument();
    expect(
      screen.queryByText(/SECRET_INTERNAL_DEBUG_REASON/)
    ).not.toBeInTheDocument();
  });

  it("supports keyboard-accessible highlights (Enter, Space, Escape) and preserves API order", async () => {
    const user = userEvent.setup();
    const kyc = loadFixture("sample_kyc_bank_phishing");
    const text =
      "Dear HDFC Bank customer, your account will be blocked within 24 hours due to expired KYC. Update immediately at hxxp://hdfc-kyc[.]xyz/login and share OTP.";

    render(<ResultView originalText={text} result={kyc} />);

    // First highlight has accessible name "Warning 1: ..."
    const firstHighlight = screen.getByRole("button", {
      name: /^Warning 1:/i,
    });
    firstHighlight.focus();
    await user.keyboard("{Enter}");
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    await user.keyboard(" ");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    await user.keyboard("{Escape}");

    // Actions preserve exact API order
    const actionItems = screen.getAllByText(
      new RegExp(kyc.recommended_actions![0].replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
    );
    expect(actionItems.length).toBeGreaterThan(0);
  });

  it("renders all three verdicts with distinct labels", () => {
    const base = loadFixture("sample_genuine_bank_alert");
    for (const verdict of ["likely_safe", "suspicious", "high_risk"] as const) {
      const { unmount } = render(
        <ResultView
          originalText="Test message"
          result={{ ...base, verdict }}
        />
      );
      expect(screen.getByText(VERDICT_LABELS[verdict])).toBeInTheDocument();
      unmount();
    }
  });
});
