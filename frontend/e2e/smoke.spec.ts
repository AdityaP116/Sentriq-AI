import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

for (const width of [360, 1280]) {
  test(`landing, scanner demo, and safety-center axe accessibility at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });

    // 1. Landing page
    await page.goto("/", { waitUntil: "networkidle" });
    await expect(
      page.getByText("Detect Scams Before They Cost You.")
    ).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth
      )
    ).toBe(false);

    // 2. Scanner + recorded demo + highlight dialog
    await page.goto("/scanner", { waitUntil: "networkidle" });
    await page.getByRole("button", { name: /Open recorded demo/i }).first().click();

    await expect(page.getByText("High Risk").first()).toBeVisible();
    const firstHighlight = page.getByRole("button", { name: /^Warning 1:/i });
    await expect(firstHighlight).toBeVisible();

    await firstHighlight.click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toBeHidden();

    const scannerAxe = await new AxeBuilder({ page }).analyze();
    expect(
      scannerAxe.violations.filter(
        (v) => v.impact === "serious" || v.impact === "critical"
      )
    ).toEqual([]);

    // 3. Safety Center
    await page.goto("/safety-center", { waitUntil: "networkidle" });
    await expect(
      page.getByText("Safety Center & Emergency Guidance")
    ).toBeVisible();
  });
}
