import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { DemoPlayer } from "./DemoPlayer";
import { RECORDED_DEMO_ITEMS } from "@/lib/demo-fixtures";

describe("DemoPlayer", () => {
  it("steps through all 6 recorded fixtures with Next and Previous without network calls", async () => {
    const user = userEvent.setup();
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const onExit = vi.fn();

    render(<DemoPlayer onExit={onExit} />);

    expect(screen.getByText("Recorded demo")).toBeInTheDocument();
    expect(
      screen.getByText(`Sample 1 of 6: ${RECORDED_DEMO_ITEMS[0].label}`)
    ).toBeInTheDocument();

    const prevBtn = screen.getByRole("button", { name: "Previous" });
    const nextBtn = screen.getByRole("button", { name: "Next" });
    expect(prevBtn).toBeDisabled();

    for (let i = 1; i < RECORDED_DEMO_ITEMS.length; i++) {
      await user.click(nextBtn);
      expect(
        screen.getByText(`Sample ${i + 1} of 6: ${RECORDED_DEMO_ITEMS[i].label}`)
      ).toBeInTheDocument();
    }

    expect(nextBtn).toBeDisabled();
    await user.click(prevBtn);
    expect(
      screen.getByText(`Sample 5 of 6: ${RECORDED_DEMO_ITEMS[4].label}`)
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Exit demo" }));
    expect(onExit).toHaveBeenCalledTimes(1);
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });
});
