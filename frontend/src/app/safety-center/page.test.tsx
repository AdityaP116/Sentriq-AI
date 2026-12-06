import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import SafetyCenterPage from "./page";

describe("SafetyCenterPage", () => {
  it("renders India 1930 helpline, cybercrime.gov.in, and interactive emergency scenarios", async () => {
    const user = userEvent.setup();
    render(<SafetyCenterPage />);

    expect(screen.getByText("Safety Center & Emergency Guidance")).toBeInTheDocument();
    expect(screen.getByText("1930")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /cybercrime\.gov\.in/i })
    ).toHaveAttribute("href", "https://cybercrime.gov.in/");

    await user.click(
      screen.getByRole("button", { name: "I shared an OTP or UPI PIN" })
    );
    expect(
      screen.getByText(/Change your net-banking and UPI PIN immediately/i)
    ).toBeInTheDocument();

    expect(screen.getByText("Digital Arrest Scams")).toBeInTheDocument();
    expect(screen.getByText("UPI Scam Prevention")).toBeInTheDocument();
  });
});
