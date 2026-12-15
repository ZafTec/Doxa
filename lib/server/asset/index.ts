import "server-only";
import { db } from "@/lib/server/db";
import { createAssetService } from "./service";
import { blobPublicUrl, createBlobStorage } from "./blob-storage";
import { createS3Storage, publicAssetUrl } from "./storage";

/** Vercel Blob when the project has a Blob store connected, otherwise S3-compatible. */
export function usesVercelBlob(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN);
}

/** Built per call so missing storage env only fails the asset routes, not the whole app. */
export function assetService() {
  const blob = usesVercelBlob();
  return createAssetService({
    prisma: db(),
    storage: blob ? createBlobStorage() : createS3Storage(),
    publicUrl: blob ? blobPublicUrl : publicAssetUrl,
  });
}
