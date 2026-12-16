import type { Metadata } from "next";
import { absoluteUrl, siteConfig } from "./config";
import { truncateForMeta } from "./text";

export type PageSeo = {
  /** Page title; the root template adds " | Doxa". */
  title: string;
  description?: string;
  /** Path for the canonical link and og:url, e.g. "/help/faq". */
  path: string;
  /**
   * Keep the page out of search results (checkout, orders, placeholders).
   * Links on it are still followed so crawlers can reach the real pages.
   */
  noindex?: boolean;
  /**
   * Leave og:image/twitter:image to a route's opengraph-image file. Without
   * one, the site-wide card from app/opengraph-image.tsx is used.
   */
  ownImage?: boolean;
  keywords?: string[];
};

/**
 * One place that turns a page's title, description and path into the full
 * set of tags: <title>, description, canonical, Open Graph, Twitter and
 * robots. Every storefront page goes through this so none of them ships
 * with a missing canonical or a social card that says the wrong thing.
 */
export function pageMetadata(seo: PageSeo): Metadata {
  const description = truncateForMeta(seo.description ?? siteConfig.description);
  const url = absoluteUrl(seo.path);
  const fullTitle = siteConfig.titleTemplate.replace("%s", seo.title);
  const image = absoluteUrl(siteConfig.ogImagePath);

  return {
    title: seo.title,
    description,
    ...(seo.keywords ? { keywords: seo.keywords } : {}),
    alternates: { canonical: url },
    openGraph: {
      siteName: siteConfig.name,
      title: fullTitle,
      description,
      url,
      type: "website",
      locale: siteConfig.locale,
      ...(seo.ownImage ? {} : { images: [{ url: image, width: 1200, height: 630, alt: siteConfig.defaultTitle }] }),
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      ...(seo.ownImage ? {} : { images: [image] }),
    },
    robots: seo.noindex ? noindex : { index: true, follow: true },
  };
}

/** Robots value for private and placeholder pages. */
export const noindex = { index: false, follow: true, googleBot: { index: false, follow: true } } as const;

/** Robots value for the admin: nothing in there is for search engines. */
export const privateArea = { index: false, follow: false, googleBot: { index: false, follow: false } } as const;
