import { afterEach, describe, expect, it } from "vitest";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import { buildPageMetadata, getProductionSiteUrl } from "./seo";

describe("seo helpers, robots, and sitemap", () => {
  const origSiteUrl = process.env.NEXT_PUBLIC_SITE_URL;

  afterEach(() => {
    if (origSiteUrl === undefined) {
      delete process.env.NEXT_PUBLIC_SITE_URL;
    } else {
      process.env.NEXT_PUBLIC_SITE_URL = origSiteUrl;
    }
  });

  it("returns URL for valid production origin and rejects localhost or invalid URLs", () => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://aiscamshield.in";
    expect(getProductionSiteUrl()?.toString()).toBe("https://aiscamshield.in/");

    process.env.NEXT_PUBLIC_SITE_URL = "http://localhost:3000";
    expect(getProductionSiteUrl()).toBeNull();

    process.env.NEXT_PUBLIC_SITE_URL = "http://127.0.0.1:3000";
    expect(getProductionSiteUrl()).toBeNull();

    process.env.NEXT_PUBLIC_SITE_URL = "not-a-valid-url";
    expect(getProductionSiteUrl()).toBeNull();
  });

  it("builds unique metadata with canonical only when production URL is configured", () => {
    delete process.env.NEXT_PUBLIC_SITE_URL;
    const withoutOrigin = buildPageMetadata({
      title: "Scanner",
      description: "Scan messages",
      path: "/scanner",
    });
    expect(withoutOrigin.alternates).toBeUndefined();
    expect(withoutOrigin.robots).toEqual({ index: true, follow: true });

    process.env.NEXT_PUBLIC_SITE_URL = "https://aiscamshield.in";
    const withOrigin = buildPageMetadata({
      title: "Hidden",
      description: "Hidden page",
      path: "/404",
      noIndex: true,
    });
    expect(withOrigin.alternates?.canonical).toBe("https://aiscamshield.in/404");
    expect(withOrigin.robots).toEqual({ index: false, follow: true });
  });

  it("generates robots.txt disallowing /api/ and sitemap.xml when production URL is set", () => {
    delete process.env.NEXT_PUBLIC_SITE_URL;
    expect(sitemap()).toEqual([]);
    expect(robots().sitemap).toBeUndefined();

    process.env.NEXT_PUBLIC_SITE_URL = "https://aiscamshield.in";
    const r = robots();
    expect(r.sitemap).toBe("https://aiscamshield.in/sitemap.xml");
    expect(Array.isArray(r.rules) ? r.rules[0].disallow : r.rules.disallow).toContain(
      "/api/"
    );

    const s = sitemap();
    expect(s.map((entry) => entry.url)).toContain("https://aiscamshield.in/scanner");
    expect(s.map((entry) => entry.url)).toContain("https://aiscamshield.in/privacy");
  });
});
