import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { HealthGate } from "./HealthGate";

describe("HealthGate", () => {
  it("stays hidden when /health responds quickly", async () => {
    const mockFetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ status: "ok", components: {} }), { status: 200 })
    );
    const { container } = render(<HealthGate requestOptions={{ fetchImpl: mockFetch }} />);
    await waitFor(() => expect(mockFetch).toHaveBeenCalledTimes(1));
    expect(container.textContent).toBe("");
  });

  it("shows waking-up banner when /health is slow", async () => {
    let resolveHealth!: (r: Response) => void;
    const mockFetch = vi.fn(
      () =>
        new Promise<Response>((resolve) => {
          resolveHealth = resolve;
        })
    );

    render(
      <HealthGate slowThresholdMs={10} requestOptions={{ fetchImpl: mockFetch }} />
    );

    expect(await screen.findByText(/Waking up the server/i)).toBeInTheDocument();
    resolveHealth(
      new Response(JSON.stringify({ status: "ok", components: {} }), { status: 200 })
    );
    await waitFor(() =>
      expect(screen.queryByText(/Waking up the server/i)).not.toBeInTheDocument()
    );
  });

  it("shows offline banner with retry and recorded demo when /health fails", async () => {
    const user = userEvent.setup();
    const onDemo = vi.fn();
    const mockFetch = vi.fn().mockRejectedValue(new TypeError("Network down"));

    render(
      <HealthGate
        requestOptions={{ fetchImpl: mockFetch }}
        onEnterDemoMode={onDemo}
      />
    );

    expect(await screen.findByText(/Server is currently unreachable/i)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Open recorded demo/i }));
    expect(onDemo).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole("button", { name: /Retry connection/i }));
    await waitFor(() => expect(mockFetch).toHaveBeenCalledTimes(2));
  });
});
