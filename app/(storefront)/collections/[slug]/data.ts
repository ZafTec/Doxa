import "server-only";
import { cache } from "react";
import { cachedCategoriesWithCounts } from "@/lib/server/catalog";
import { findBySlug } from "@/lib/util/slug";

/** The category behind /collections/<slug>, shared by the page, metadata and OG card. */
export const loadCollection = cache(async (slug: string) => {
  const rows = await cachedCategoriesWithCounts().catch(() => []);
  return findBySlug(rows, slug) ?? null;
});

export function collectionDescription(name: string, count: number): string {
  const watches = count === 1 ? "watch" : "watches";
  return `${name} watches at Doxa: ${count} ${watches} with honest prices in Birr and clear specs. See every model, colour and stock level.`;
}
