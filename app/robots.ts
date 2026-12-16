import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/seo/config";

/**
 * Crawl rules. Private and transactional routes are disallowed; they also
 * carry noindex in their metadata (see lib/seo/metadata.ts) for crawlers
 * that reach them by a link. Auth is the real protection for /admin and the
 * order pages, not this file.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin", "/api/", "/checkout", "/order/"],
      },
    ],
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
