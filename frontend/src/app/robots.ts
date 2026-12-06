import type { MetadataRoute } from "next";
import { getProductionSiteUrl } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getProductionSiteUrl();

  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/scanner", "/safety-center", "/privacy", "/contact"],
        disallow: ["/api/"],
      },
    ],
    ...(siteUrl
      ? { sitemap: new URL("/sitemap.xml", siteUrl).toString() }
      : {}),
  };
}
