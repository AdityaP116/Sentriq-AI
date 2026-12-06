import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import HomePage from "./page";
import { UI_STRINGS } from "@/lib/i18n";

describe("HomePage error and retry states", () => {
  it("shows 429 error banner with Retry button and retries on click", async () => {
    const user = userEvent.setup();
    const fetchMock = vi
      .fn()
      // /health
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ status: "ok", components: {} }), {
          status: 200,
        })
      )
      // /samples
      .mockResolvedValueOnce(new Response(JSON.stringify([]), { status: 200 }))
      // first /analyze -> 429
      .mockResolvedValueOnce(new Response("rate limited", { status: 429 }))
      // retry /analyze -> 200
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            analysis_id: "id-retry",
            degraded: false,
            input_language: "en",
            risk_score: 10,
            verdict: "likely_safe",
            confidence: 0.9,
            scam_type: "safe",
            summary: "Safe message.",
            tactics: [],
            red_flags: [],
            urls: [],
            score_breakdown: {},
            recommended_actions: ["Stay cautious"],
            legit_version: "Looks genuine.",
            tip: "Check carefully.",
          }),
          { status: 200 }
        )
      );

    vi.stubGlobal("fetch", fetchMock);

    render(<HomePage />);
    const textarea = screen.getByRole("textbox");
    await user.type(textarea, "Hello friend");
    await user.click(
      screen.getByRole("button", { name: UI_STRINGS.home.submitButton })
    );

    expect(
      await screen.findByText(UI_STRINGS.errors.rateLimited)
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: UI_STRINGS.result.retryButton })
    );

    await waitFor(() =>
      expect(screen.getByText("Likely Safe")).toBeInTheDocument()
    );
    vi.unstubAllGlobals();
  });
});
