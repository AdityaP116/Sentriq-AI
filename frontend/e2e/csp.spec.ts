import { expect, test } from "@playwright/test";

test("production build loads under strict CSP and hydrates interactive scanner controls", async ({
  page,
}) => {
  const cspErrors: string[] = [];
  const pageErrors: string[] = [];

  page.on("console", (msg) => {
    if (
      msg.type() === "error" &&
      msg.text().toLowerCase().includes("content security policy")
    ) {
      cspErrors.push(msg.text());
    }
  });
  page.on("pageerror", (err) => pageErrors.push(err.message));

  const resp = await page.goto("/scanner", { waitUntil: "networkidle" });
  expect(resp?.status()).toBe(200);
  expect(resp?.headers()["content-security-policy"]).toContain("nonce-");

  await page.getByRole("tab", { name: "Link" }).click();
  await page.getByRole("button", { name: /Check if it's a scam/i }).click();
  await expect(
    page.getByText(/Please enter a message or link to check/i)
  ).toBeVisible();

  expect(cspErrors).toEqual([]);
  expect(pageErrors).toEqual([]);
});
