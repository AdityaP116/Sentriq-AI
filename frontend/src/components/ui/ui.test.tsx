import { useState } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { Banner, type BannerVariant } from "./Banner";
import { BottomSheet } from "./BottomSheet";
import { Modal } from "./Modal";
import { Popover } from "./Popover";
import { Tabs } from "./Tabs";

function OverlayHarness({ kind }: { kind: "popover" | "sheet" | "modal" }) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button type="button" onClick={() => setOpen(true)}>
        Open {kind}
      </button>
      {kind === "popover" ? (
        <Popover open={open} onClose={() => setOpen(false)} title="Popover Title">
          <button type="button">Inside Action</button>
        </Popover>
      ) : null}
      {kind === "sheet" ? (
        <BottomSheet open={open} onClose={() => setOpen(false)} title="Sheet Title">
          <button type="button">Inside Action</button>
        </BottomSheet>
      ) : null}
      {kind === "modal" ? (
        <Modal open={open} onClose={() => setOpen(false)} title="Modal Title">
          <button type="button">Inside Action</button>
        </Modal>
      ) : null}
    </div>
  );
}

describe("Shared UI components", () => {
  it.each(["popover", "sheet", "modal"] as const)(
    "%s traps focus, closes on Escape, and returns focus to trigger",
    async (kind) => {
      const user = userEvent.setup();
      render(<OverlayHarness kind={kind} />);

      const trigger = screen.getByRole("button", { name: `Open ${kind}` });
      await user.click(trigger);

      expect(screen.getByRole("dialog")).toBeInTheDocument();
      const closeBtn = screen.getByRole("button", { name: "Close" });
      const insideBtn = screen.getByRole("button", { name: "Inside Action" });

      expect(closeBtn).toHaveFocus();
      await user.tab();
      expect(insideBtn).toHaveFocus();
      await user.tab();
      expect(closeBtn).toHaveFocus();

      await user.keyboard("{Escape}");
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(trigger).toHaveFocus();
    }
  );

  it("Tabs supports ArrowRight, ArrowLeft, Home, and End keyboard navigation", async () => {
    const user = userEvent.setup();
    function TabsHarness() {
      const [active, setActive] = useState("one");
      return (
        <Tabs
          activeId={active}
          onChange={setActive}
          items={[
            { id: "one", label: "One", content: <p>Panel One</p> },
            { id: "two", label: "Two", content: <p>Panel Two</p> },
            { id: "three", label: "Three", content: <p>Panel Three</p> },
          ]}
        />
      );
    }

    render(<TabsHarness />);
    const tabOne = screen.getByRole("tab", { name: "One" });
    tabOne.focus();

    await user.keyboard("{ArrowRight}");
    expect(screen.getByText("Panel Two")).toBeInTheDocument();
    await user.keyboard("{End}");
    expect(screen.getByText("Panel Three")).toBeInTheDocument();
    await user.keyboard("{Home}");
    expect(screen.getByText("Panel One")).toBeInTheDocument();
    await user.keyboard("{ArrowLeft}");
    expect(screen.getByText("Panel Three")).toBeInTheDocument();
  });

  it.each(["info", "safe", "warn", "danger", "neutral"] as BannerVariant[])(
    "Banner renders %s variant with text",
    (variant) => {
      render(
        <Banner variant={variant} title={`Title ${variant}`}>
          Body {variant}
        </Banner>
      );
      expect(screen.getByText(`Title ${variant}`)).toBeInTheDocument();
      expect(screen.getByText(`Body ${variant}`)).toBeInTheDocument();
    }
  );
});
