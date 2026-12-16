import type { MetadataRoute } from "next";
import { itemsApi } from "@/lib/api";
import { absoluteUrl } from "@/lib/seo/config";
import { cachedCategoriesWithCounts } from "@/lib/server/catalog";
import { collectionPath } from "@/lib/util/slug";

// Regenerate hourly - frequent enough to pick up new/removed catalog items
// without hammering the backend on every crawl.
export const revalidate = 3600;

type StaticRoute = {
  path: string;
  changeFrequency: NonNullable<MetadataRoute.Sitemap[number]["changeFrequency"]>;
  priority: number;
};

// Every real, indexable storefront page. Placeholders (journal, retailers,
// service), tracking, checkout and order pages are noindex and stay out: a
// sitemap entry for a page that asks not to be indexed sends mixed signals.
const staticRoutes: StaticRoute[] = [
  { path: "/", changeFrequency: "daily", priority: 1 },
  { path: "/collections", changeFrequency: "weekly", priority: 0.6 },
  { path: "/about", changeFrequency: "monthly", priority: 0.4 },
  { path: "/contact", changeFrequency: "yearly", priority: 0.3 },
  { path: "/newsletter", changeFrequency: "yearly", priority: 0.3 },
  { path: "/help/shipping", changeFrequency: "monthly", priority: 0.3 },
  { path: "/help/returns", changeFrequency: "monthly", priority: 0.3 },
  { path: "/help/faq", changeFrequency: "monthly", priority: 0.3 },
  { path: "/legal/privacy", changeFrequency: "yearly", priority: 0.1 },
  { path: "/legal/terms", changeFrequency: "yearly", priority: 0.1 },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticEntries = (latest?: Date): MetadataRoute.Sitemap => staticRoutes.map((route) => ({
    url: absoluteUrl(route.path),
    ...(route.path === "/" && latest ? { lastModified: latest } : {}),
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));

  const [items, categories] = await Promise.all([
    fetchAllItems(),
    cachedCategoriesWithCounts().catch(() => []),
  ]);
  const latest = items.reduce<Date | undefined>((max, item) => {
    const at = new Date(item.updatedAt);
    return !max || at > max ? at : max;
  }, undefined);

  const categoryEntries: MetadataRoute.Sitemap = categories
    .filter((c) => c.itemCount > 0)
    .map((c) => ({
      url: absoluteUrl(collectionPath(c.name)),
      lastModified: new Date(c.updatedAt),
      changeFrequency: "weekly",
      priority: 0.7,
    }));

  const itemEntries: MetadataRoute.Sitemap = items.map((item) => ({
    url: absoluteUrl(`/watches/${item.id}`),
    lastModified: item.updatedAt,
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  return [...staticEntries(latest), ...categoryEntries, ...itemEntries];
}

async function fetchAllItems() {
  const pageSize = 100;
  const all: Awaited<ReturnType<typeof itemsApi.list>>["data"] = [];

  for (let pageNumber = 0; ; pageNumber++) {
    const page = await itemsApi.list({ pageNumber, pageSize }).catch(() => null);
    if (!page || page.data.length === 0) break;
    all.push(...page.data);
    if (page.data.length < pageSize) break;
  }

  return all;
}
