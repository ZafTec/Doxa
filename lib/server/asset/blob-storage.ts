import { del, head, put } from "@vercel/blob";
import { generateClientTokenFromReadWriteToken } from "@vercel/blob/client";
import { requiredEnv } from "@/lib/server/env";
import type { AssetStorage } from "./storage";

/**
 * Vercel Blob (connected to the Vercel project, which sets
 * BLOB_READ_WRITE_TOKEN). Browsers upload straight to Blob with a short-lived
 * client token scoped to one pathname, size and content type, so large images
 * never pass through a function.
 */
export function createBlobStorage(): AssetStorage {
  const token = requiredEnv("BLOB_READ_WRITE_TOKEN");

  return {
    async presignPut() {
      throw new Error("Vercel Blob uploads use client tokens, not presigned URLs");
    },

    async clientUploadToken(key, contentType, maxBytes, expiresIn) {
      return generateClientTokenFromReadWriteToken({
        token,
        pathname: key,
        allowedContentTypes: [contentType],
        maximumSizeInBytes: maxBytes,
        validUntil: Date.now() + expiresIn * 1000,
        addRandomSuffix: false,
      });
    },

    async stat(key) {
      const blob = await head(key, { token });
      return { size: blob.size, etag: blob.uploadedAt.toISOString(), url: blob.url };
    },

    async write(key, body, contentType) {
      await put(key, Buffer.from(body), { access: "public", contentType, token, addRandomSuffix: false });
    },

    async delete(key) {
      await del(key, { token });
    },
  };
}

/** Public URL of a blob: https://<store id>.public.blob.vercel-storage.com/<pathname>. */
export function blobPublicUrl(key: string): string {
  const token = requiredEnv("BLOB_READ_WRITE_TOKEN");
  const storeId = token.split("_")[3];
  if (!storeId) throw new Error("BLOB_READ_WRITE_TOKEN has an unexpected format");
  return `https://${storeId.toLowerCase()}.public.blob.vercel-storage.com/${key}`;
}
