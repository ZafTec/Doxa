import "server-only";
import { db } from "@/lib/server/db";
import { createAssetService } from "./service";
import { createS3Storage, publicAssetUrl } from "./storage";

/** Built per call so missing storage env only fails the asset routes, not the whole app. */
export function assetService() {
  return createAssetService({
    prisma: db(),
    storage: createS3Storage(),
    publicUrl: publicAssetUrl,
  });
}
