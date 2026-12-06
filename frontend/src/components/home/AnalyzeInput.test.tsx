import { useState } from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { AnalyzeInput, type InputTab } from "./AnalyzeInput";
import { MAX_INPUT_CODE_POINTS } from "@/lib/schema-limits";
import { UI_STRINGS } from "@/lib/i18n";

function Harness({
  initialTab = "text",
  initialValue = "",
  loading = false,
  onSubmit = vi.fn(),
  onCancel = vi.fn(),
  slowThresholdMs = 10_000,
}: {
  initialTab?: InputTab;
  initialValue?: string;
  loading?: boolean;
  onSubmit?: (tab: InputTab, content: string) => void;
  onCancel?: () => void;
  slowThresholdMs?: number;
}) {
  const [tab, setTab] = useState<InputTab>(initialTab);
  const [val, setVal] = useState(initialValue);
  return (
    <AnalyzeInput
      activeTab={tab}
      onTabChange={setTab}
      value={val}
      onChange={setVal}
      loading={loading}
      onSubmit={onSubmit}
      onCancel={onCancel}
      slowThresholdMs={slowThresholdMs}
      rotateIntervalMs={50}
    />
  );
}

describe("AnalyzeInput", () => {
  it("validates empty and oversize input using code points", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<Harness onSubmit={onSubmit} />);

    await user.click(screen.getByRole("button", { name: UI_STRINGS.home.submitButton }));
    expect(screen.getByText(UI_STRINGS.home.emptyError)).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();

    // Emoji counts as 1 code point, not 2 UTF-16 units
    const emojiStr = "🚀".repeat(MAX_INPUT_CODE_POINTS);
    const { rerender } = render(
      <AnalyzeInput
        activeTab="text"
        onTabChange={vi.fn()}
        value={emojiStr}
        onChange={vi.fn()}
        loading={false}
        onSubmit={onSubmit}
        onCancel={vi.fn()}
      />
    );
    expect(screen.getAllByTestId("char-counter")[1]).toHaveTextContent(
      `${MAX_INPUT_CODE_POINTS} / ${MAX_INPUT_CODE_POINTS}`
    );

    rerender(
      <AnalyzeInput
        activeTab="text"
        onTabChange={vi.fn()}
        value={emojiStr + "a"}
        onChange={vi.fn()}
        loading={false}
        onSubmit={onSubmit}
        onCancel={vi.fn()}
      />
    );
    const submitBtns = screen.getAllByRole("button", {
      name: UI_STRINGS.home.submitButton,
    });
    await user.click(submitBtns[1]);
    expect(screen.getByText(UI_STRINGS.home.oversizeError)).toBeInTheDocument();
  });

  it("handles paste, clipboard permission denied, and clear", async () => {
    const user = userEvent.setup();
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        readText: vi.fn().mockResolvedValue("Pasted scam SMS"),
      },
    });

    render(<Harness />);
    await user.click(screen.getByRole("button", { name: UI_STRINGS.home.pasteButton }));
    expect(await screen.findByDisplayValue("Pasted scam SMS")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: UI_STRINGS.home.clearButton }));
    expect(screen.getByRole("textbox")).toHaveValue("");

    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        readText: vi.fn().mockRejectedValue(new Error("Permission denied")),
      },
    });
    await user.click(screen.getByRole("button", { name: UI_STRINGS.home.pasteButton }));
    expect(await screen.findByText(UI_STRINGS.home.clipboardDenied)).toBeInTheDocument();
  });

  it("submits bare domain on Link tab with Enter", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<Harness onSubmit={onSubmit} />);

    await user.click(screen.getByRole("tab", { name: UI_STRINGS.home.tabLink }));
    const input = screen.getByPlaceholderText(UI_STRINGS.home.linkPlaceholder);
    await user.type(input, "hdfc-kyc.xyz{Enter}");
    expect(onSubmit).toHaveBeenCalledWith("url", "hdfc-kyc.xyz");
  });

  it("submits Message tab with Ctrl+Enter", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<Harness onSubmit={onSubmit} />);

    const textarea = screen.getByRole("textbox");
    await user.type(textarea, "Urgent KYC update");
    await user.keyboard("{Control>}{Enter}{/Control}");
    expect(onSubmit).toHaveBeenCalledWith("text", "Urgent KYC update");
  });

  it("disables submit during loading, shows slow note, and calls onCancel", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    const onCancel = vi.fn();
    render(
      <Harness
        initialValue="test"
        loading={true}
        onSubmit={onSubmit}
        onCancel={onCancel}
        slowThresholdMs={15}
      />
    );

    const submitBtn = screen.getByRole("button", {
      name: UI_STRINGS.home.submittingButton,
    });
    expect(submitBtn).toBeDisabled();

    await waitFor(() =>
      expect(screen.getByText(UI_STRINGS.home.stillWorkingNote)).toBeInTheDocument()
    );

    await user.click(screen.getByRole("button", { name: UI_STRINGS.home.cancelButton }));
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onSubmit).not.toHaveBeenCalled();
  });
});
