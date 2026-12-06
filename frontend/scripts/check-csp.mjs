import { chromium } from "playwright";

const url = process.env.CHECK_URL || "http://127.0.0.1:3100/";
const browser = await chromium.launch({ channel: "msedge", headless: true });
const page = await browser.newPage();

const cspErrors = [];
const pageErrors = [];

page.on("console", (msg) => {
  if (
    msg.type() === "error" &&
    msg.text().toLowerCase().includes("content security policy")
  ) {
    cspErrors.push(msg.text());
  }
});
page.on("pageerror", (err) => pageErrors.push(err.message));

const resp = await page.goto(url, { waitUntil: "networkidle" });
console.log("HTTP_STATUS:", resp?.status());
console.log("CSP_HEADER:", Boolean(resp?.headers()["content-security-policy"]));

await page.getByRole("tab", { name: "Link" }).click();
await page.getByRole("button", { name: /Check if it's a scam/i }).click();
await page.getByText(/Please enter a message or link to check/i).waitFor({ timeout: 5000 });

console.log("BUTTON_CLICK_OK: true");
console.log("CSP_ERRORS:", cspErrors.length);
console.log("PAGE_ERRORS:", pageErrors.length);

await browser.close();
if (cspErrors.length > 0 || pageErrors.length > 0) {
  process.exit(1);
}
