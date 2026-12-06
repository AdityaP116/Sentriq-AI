import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

for (const width of [360, 1280]) {
  test(`smoke and axe accessibility at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/", { waitUntil: "networkidle" });

    // No horizontal overflow
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(hasOverflow).toBe(false);

    // Open recorded demo so test works deterministically without needing live backend
    await page.getByRole("button", { name: /Open recorded demo/i }).first().click();

    await expect(page.getByText("High Risk").first()).toBeVisible();
    const firstHighlight = page.getByRole("button", { name: /^Warning 1:/i });
    await expect(firstHighlight).toBeVisible();

    await firstHighlight.click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toBeHidden();

    const axeResults = await new AxeBuilder({ page }).analyze();
    const serious = axeResults.violations.filter(
      (v) => v.impact === "serious" || v.impact === "critical"
    );
    expect(serious).toEqual([]);
  });
}
