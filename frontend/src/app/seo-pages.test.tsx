import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import NotFound from "./not-found";
import PrivacyPage from "./privacy/page";
import ContactPage from "./contact/page";

describe("PrivacyPage, NotFound, and ContactPage", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders PrivacyPage with single H1, breadcrumbs, and verified storage/redaction disclosures", () => {
    render(<PrivacyPage />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByText("Privacy Policy", { selector: "h1" })).toBeInTheDocument();
    expect(screen.getByText(/PIIRedactingFilter/i)).toBeInTheDocument();
    expect(screen.getByText(/does not load Google Analytics/i)).toBeInTheDocument();
  });

  it("renders custom NotFound page with Home and Scam Scanner links", () => {
    render(<NotFound />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("link", { name: /Back to Home/i })).toHaveAttribute(
      "href",
      "/"
    );
    expect(
      screen.getByRole("link", { name: /Open Scam Scanner/i })
    ).toHaveAttribute("href", "/scanner");
  });

  it("renders ContactPage and shows honest 503 delivery error when unconfigured", async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          ok: false,
          code: "DELIVERY_NOT_CONFIGURED",
          error:
            "Contact message delivery is not configured on this server. No message was sent.",
        }),
        { status: 503, headers: { "Content-Type": "application/json" } }
      )
    );

    render(<ContactPage />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);

    await user.type(screen.getByLabelText("Full Name"), "Asha Rao");
    await user.type(screen.getByLabelText("Email Address"), "asha@example.com");
    await user.type(
      screen.getByLabelText("Message"),
      "Checking how false positive feedback works."
    );
    await user.click(screen.getByRole("button", { name: /Send Message/i }));

    expect(
      await screen.findByText(/Contact message delivery is not configured/i)
    ).toBeInTheDocument();
  });
});
