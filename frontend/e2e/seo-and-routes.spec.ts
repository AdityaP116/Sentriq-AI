import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.describe("SEO, redirects, metadata, and new routes", () => {
  test("redirects, robots.txt, sitemap.xml, metadata, and JSON-LD work as expected", async ({
    page,
    request,
  }) => {
    // Redirects: Next.js permanent: true emits HTTP 308
    const scanRedirect = await request.get("/scan", { maxRedirects: 0 });
    expect(scanRedirect.status()).toBe(308);
    expect(scanRedirect.headers()["location"]).toBe("/scanner");

    const safetyRedirect = await request.get("/safety", { maxRedirects: 0 });
    expect(safetyRedirect.status()).toBe(308);
    expect(safetyRedirect.headers()["location"]).toBe("/safety-center");

    const homeRedirect = await request.get("/home", { maxRedirects: 0 });
    expect(homeRedirect.status()).toBe(308);
    expect(homeRedirect.headers()["location"]).toBe("/");

    // robots.txt & sitemap.xml
    const robotsRes = await request.get("/robots.txt");
    expect(robotsRes.status()).toBe(200);
    const robotsText = await robotsRes.text();
    expect(robotsText).toContain("Disallow: /api/");

    const sitemapRes = await request.get("/sitemap.xml");
    expect(sitemapRes.status()).toBe(200);

    // OpenGraph image
    const ogRes = await request.get("/opengraph-image");
    expect(ogRes.status()).toBe(200);
    expect(ogRes.headers()["content-type"]).toContain("image/png");

    // Landing page metadata, single H1, Organization JSON-LD, lazy WebP image
    await page.goto("/");
    await expect(page).toHaveTitle(/AI Scam Shield/i);
    expect(await page.locator("h1").count()).toBe(1);
    const jsonLd = await page
      .locator('script[type="application/ld+json"]')
      .textContent();
    expect(jsonLd).toContain('"@type":"Organization"');

    const diagramImg = page.locator('img[src*="scam-shield-layers.webp"]');
    await expect(diagramImg).toHaveAttribute("alt", /4-layer detection pipeline/i);
    await expect(diagramImg).toHaveAttribute("loading", "lazy");

    // Privacy, Contact, and 404 accessibility & single H1
    for (const route of ["/privacy", "/contact", "/non-existent-route-404"]) {
      await page.goto(route);
      expect(await page.locator("h1").count()).toBe(1);
      const axe = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa"])
        .analyze();
      const serious = axe.violations.filter(
        (v) => v.impact === "serious" || v.impact === "critical"
      );
      expect(serious, `Axe violations on ${route}`).toEqual([]);
    }

    // Contact form validation & honest 503 when unconfigured
    await page.goto("/contact");
    await page.getByLabel("Full Name").fill("Asha Rao");
    await page.getByLabel("Email Address").fill("asha@example.com");
    await page
      .getByLabel("Message")
      .fill("Verifying server-side validation and delivery status.");
    await page.getByRole("button", { name: /Send Message/i }).click();
    await expect(
      page.getByText(/Contact message delivery is not configured/i)
    ).toBeVisible();
  });
});
