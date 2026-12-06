import type { MetadataRoute } from "next";
import { getProductionSiteUrl } from "@/lib/seo";

const PUBLIC_ROUTES: Array<{
  path: string;
  changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"];
  priority: number;
}> = [
  { path: "/", changeFrequency: "weekly", priority: 1.0 },
  { path: "/scanner", changeFrequency: "weekly", priority: 0.9 },
  { path: "/safety-center", changeFrequency: "weekly", priority: 0.8 },
  { path: "/privacy", changeFrequency: "monthly", priority: 0.5 },
  { path: "/contact", changeFrequency: "monthly", priority: 0.5 },
];

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = getProductionSiteUrl();
  if (!siteUrl) {
    return [];
  }

  return PUBLIC_ROUTES.map((route) => ({
    url: new URL(route.path, siteUrl).toString(),
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));
}
