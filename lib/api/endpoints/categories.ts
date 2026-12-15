import "server-only";
import { cachedListCategories, catalogTags } from "@/lib/server/catalog";
import { listCategories } from "@/lib/server/category/service";
import { db } from "@/lib/server/db";
import type { Category } from "./types";

export const categoryTags = {
  all: catalogTags.categories,
} as const;

export const categoriesApi = {
  /** Pass `revalidate: 0` to bypass the data cache. */
  list: (opts?: { revalidate?: number | false }): Promise<Category[]> =>
    opts?.revalidate === 0 ? listCategories(db()) : cachedListCategories(),
};
