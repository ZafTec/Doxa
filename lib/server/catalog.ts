import "server-only";
import { revalidateTag, unstable_cache } from "next/cache";
import { db } from "@/lib/server/db";
import { listCategories, listCategoriesWithCounts } from "@/lib/server/category/service";
import { getStoreSettings } from "@/lib/server/settings/service";
import { getPolicy } from "@/lib/server/policy/service";
import type { PolicySlug } from "@/lib/content/policies";
import { findItemDetails, listItems } from "@/lib/server/item/service";
import type { ItemQueryDto } from "@/lib/server/item/schema";

/**
 * Cached catalog reads for server components. These replace the old
 * fetch-with-`next.tags` calls to the NestJS API: same tags, same lifetimes,
 * and now the admin routes actually invalidate them on writes.
 */
export const catalogTags = {
  items: "items",
  item: (id: string) => `item:${id}`,
  categories: "categories",
  settings: "settings",
  policies: "policies",
} as const;

export const cachedListItems = unstable_cache(
  (query: ItemQueryDto) => listItems(db(), query),
  ["catalog:items:list"],
  { tags: [catalogTags.items], revalidate: 60 },
);

export const cachedItemDetails = (id: string) =>
  unstable_cache(() => findItemDetails(db(), id), ["catalog:items:details", id], {
    tags: [catalogTags.items, catalogTags.item(id)],
    revalidate: 60,
  })();

export const cachedListCategories = unstable_cache(
  () => listCategories(db()),
  ["catalog:categories:list"],
  { tags: [catalogTags.categories], revalidate: 300 },
);

export const cachedCategoriesWithCounts = unstable_cache(
  () => listCategoriesWithCounts(db()),
  ["catalog:categories:counts"],
  { tags: [catalogTags.categories, catalogTags.items], revalidate: 300 },
);

/** Store settings for the storefront (delivery fee, payment methods, contact). */
export const cachedStoreSettings = unstable_cache(
  () => getStoreSettings(db()),
  ["store:settings"],
  { tags: [catalogTags.settings], revalidate: 300 },
);

/** A policy page's text (saved version or the built-in draft). */
export const cachedPolicy = (slug: PolicySlug) =>
  unstable_cache(() => getPolicy(db(), slug), ["store:policy", slug], {
    tags: [catalogTags.policies],
    revalidate: 300,
  })();

/** Expire immediately (not stale-while-revalidate) so admins see their own edits. */
function expire(tag: string) {
  revalidateTag(tag, { expire: 0 });
}

export function invalidateItems(itemId?: string) {
  expire(catalogTags.items);
  if (itemId) expire(catalogTags.item(itemId));
}

export function invalidateCategories() {
  expire(catalogTags.categories);
}

export function invalidateSettings() {
  expire(catalogTags.settings);
}

export function invalidatePolicies() {
  expire(catalogTags.policies);
}
