import "server-only";
import { assetService } from "@/lib/server/asset";
import { requireEditor } from "@/lib/server/auth/session";
import type { Asset } from "./types";

export const assetsAdminApi = {
  /** Admin-only - every stored field of a variant's assets, in display order. */
  byVariant: async (itemVariantId: string): Promise<Asset[]> => {
    await requireEditor();
    const rows = await assetService().listAssetsForVariant(itemVariantId);
    return rows.map((row) => ({ ...row, createdAt: row.createdAt.toISOString() }));
  },
};
