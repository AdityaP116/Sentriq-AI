import type { Metadata } from "next";

export const SITE_NAME = "AI Scam Shield";
export const SITE_DESCRIPTION =
  "Detect, explain, and prevent digital scams across suspicious messages and URLs.";

function isLocalHostname(hostname: string): boolean {
  return (
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname === "::1" ||
    hostname.endsWith(".local")
  );
}

/**
 * Returns the configured public site URL when NEXT_PUBLIC_SITE_URL is set to
 * a valid non-localhost http(s) origin. Returns null otherwise so localhost
 * never becomes a production canonical URL.
 */
export function getProductionSiteUrl(): URL | null {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    if (isLocalHostname(parsed.hostname)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export interface PageMetadataOptions {
  title: string;
  description: string;
  path: string;
  noIndex?: boolean;
}

export function buildPageMetadata({
  title,
  description,
  path,
  noIndex = false,
}: PageMetadataOptions): Metadata {
  const siteUrl = getProductionSiteUrl();
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;

  return {
    title,
    description,
    ...(siteUrl
      ? {
          alternates: {
            canonical: new URL(normalizedPath, siteUrl).toString(),
          },
        }
      : {}),
    robots: noIndex
      ? { index: false, follow: true }
      : { index: true, follow: true },
    openGraph: {
      title,
      description,
      type: "website",
      siteName: SITE_NAME,
      ...(siteUrl
        ? { url: new URL(normalizedPath, siteUrl).toString() }
        : {}),
      images: [
        {
          url: "/opengraph-image",
          width: 1200,
          height: 630,
          alt: `${SITE_NAME} — Detect, Explain & Prevent Digital Scams`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ["/opengraph-image"],
    },
  };
}
