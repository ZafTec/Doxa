/**
 * Single source of truth for site-wide SEO facts. Everything metadata-related
 * (root layout, per-page generateMetadata, sitemap, robots, the OG image)
 * reads from here so there is exactly one place to update the site name,
 * base URL, or default copy - see AGENTS.md "Design language" for why we
 * don't want a second copy of this drifting into individual pages.
 */

/**
 * The public origin. NEXT_PUBLIC_SITE_URL wins when set; otherwise Vercel's
 * production domain (which becomes the custom domain once one is attached and
 * set as primary), so canonical links, the sitemap and OG tags follow the
 * domain without a code change. See docs/custom-domain.md.
 */
export function resolveSiteUrl(env: Record<string, string | undefined> = process.env): string {
  const vercelHost = env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL || env.VERCEL_PROJECT_PRODUCTION_URL;
  const raw = env.NEXT_PUBLIC_SITE_URL || (vercelHost ? `https://${vercelHost}` : "http://localhost:3000");
  return raw.replace(/\/+$/, "");
}

function siteUrl(): string {
  return resolveSiteUrl({
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
    NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL: process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL,
    VERCEL_PROJECT_PRODUCTION_URL: process.env.VERCEL_PROJECT_PRODUCTION_URL,
  });
}

export const siteConfig = {
  name: "Doxa",
  url: siteUrl(),
  /** Used as the <title> template suffix and OG site_name. */
  titleTemplate: "%s | Doxa",
  defaultTitle: "Doxa - Watches",
  /** Short form for tight spaces (the OG card, social bios). */
  tagline: "Honest pricing, clear specs. No upsell games.",
  /**
   * Grounded in PRODUCT.md's confirmed positioning (price/value transparency,
   * curated catalog, Ethiopia launch market) - nothing invented here.
   */
  description:
    "Doxa is a straightforward watch storefront: honest pricing, clear specs, no upsell games. Browse a curated watch catalog, shipping from Addis Ababa.",
  baseKeywords: [
    "Doxa",
    "watches",
    "watch store",
    "buy watches online",
    "watches Ethiopia",
    "watches Addis Ababa",
  ],
  ogImagePath: "/opengraph-image",
  locale: "en_US",
  /** Shown in Organization structured data and the manifest. */
  logoPath: "/icons/icon-512.png",
  /** Where the shop is based; the only delivery area at launch. */
  city: "Addis Ababa",
  countryCode: "ET",
} as const;

export function absoluteUrl(path: string): string {
  return `${siteConfig.url}${path.startsWith("/") ? path : `/${path}`}`;
}
