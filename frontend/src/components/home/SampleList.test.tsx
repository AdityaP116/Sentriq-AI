import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { SampleList } from "./SampleList";
import { UI_STRINGS } from "@/lib/i18n";

describe("SampleList", () => {
  it("shows loading skeleton, then renders samples and triggers click", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    const mockFetch = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify([
          { id: "s1", label: "KYC Scam", text: "Update KYC now" },
        ]),
        { status: 200 }
      )
    );

    render(
      <SampleList
        onSelectSample={onSelect}
        requestOptions={{ fetchImpl: mockFetch }}
      />
    );

    const buttons = await screen.findAllByRole("button", { name: /KYC Scam/i });
    await user.click(buttons[0]);
    expect(onSelect).toHaveBeenCalledWith({
      id: "s1",
      label: "KYC Scam",
      text: "Update KYC now",
    });
  });

  it("shows error banner and retries on failure", async () => {
    const user = userEvent.setup();
    const mockFetch = vi
      .fn()
      .mockRejectedValueOnce(new TypeError("offline"))
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify([{ id: "s1", label: "Bank Alert", text: "Debited" }]),
          { status: 200 }
        )
      );

    render(
      <SampleList
        onSelectSample={vi.fn()}
        requestOptions={{ fetchImpl: mockFetch }}
      />
    );

    expect(await screen.findByText(UI_STRINGS.home.samplesError)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: UI_STRINGS.home.samplesRetry }));
    await waitFor(() => expect(mockFetch).toHaveBeenCalledTimes(2));
    expect(await screen.findAllByText("Bank Alert")).not.toHaveLength(0);
  });
});
