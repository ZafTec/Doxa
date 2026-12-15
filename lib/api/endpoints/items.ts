import "server-only";
import { ApiError } from "../errors";
import { cachedItemDetails, cachedListItems, catalogTags } from "@/lib/server/catalog";
import { db } from "@/lib/server/db";
import { findItemDetails, listItems } from "@/lib/server/item/service";
import type { ItemDetails, ItemListItem, ItemListQuery, Paginated } from "./types";

export const itemTags = {
  all: catalogTags.items,
  byId: catalogTags.item,
} as const;

type ReadOptions = {
  /** Pass `0` to bypass the data cache (admin screens that must show fresh rows). */
  revalidate?: number | false;
};

/** Server-side catalog reads. Straight to the database; no HTTP hop. */
export const itemsApi = {
  list: (query: ItemListQuery = {}, opts?: ReadOptions): Promise<Paginated<ItemListItem>> =>
    opts?.revalidate === 0 ? listItems(db(), query) : cachedListItems(query),

  /** PDP read with variant-specific content and assets. Throws a 404 ApiError when missing. */
  details: async (id: string, opts?: ReadOptions): Promise<ItemDetails> => {
    const details =
      opts?.revalidate === 0 ? await findItemDetails(db(), id) : await cachedItemDetails(id);
    if (!details) throw new ApiError("Item not found", 404);
    return details;
  },
};
