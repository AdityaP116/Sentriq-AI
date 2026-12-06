import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";

const url = process.env.CHECK_URL || "http://127.0.0.1:3110/";
const outDir = path.resolve(process.cwd(), "..", "docs", "screenshots");
fs.mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch({ channel: "msedge", headless: true });

for (const width of [360, 1280]) {
  const page = await browser.newPage({ viewport: { width, height: 800 } });
  await page.goto(url, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: /Open recorded demo/i }).first().click();

  // Sample 1: High Risk
  await page.getByText("High Risk").first().waitFor();
  await page.screenshot({ path: path.join(outDir, `high_risk_${width}px.png`), fullPage: true });

  // Advance to Sample 6: Likely Safe
  const nextBtn = page.getByRole("button", { name: "Next" });
  for (let i = 0; i < 5; i++) {
    await nextBtn.click();
  }
  await page.getByText("Likely Safe").first().waitFor();
  await page.screenshot({ path: path.join(outDir, `likely_safe_${width}px.png`), fullPage: true });
  await page.close();
}

await browser.close();
console.log("Screenshots saved to", outDir);
