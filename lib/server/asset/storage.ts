import {
  DeleteObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { requiredEnv } from "@/lib/server/env";

/**
 * The handful of object-storage operations the asset flow needs. Backed by
 * the AWS SDK so it runs on Vercel's Node runtime and talks to any
 * S3-compatible store: Cloudflare R2, MinIO, AWS S3, Backblaze B2.
 */
export interface AssetStorage {
  /** Presigned PUT URL a browser can upload to directly. */
  presignPut(key: string, contentType: string, expiresIn: number): Promise<string>;
  /** `url` when the store knows the public URL itself (Vercel Blob). */
  stat(key: string): Promise<{ size: number; etag: string; url?: string }>;
  write(key: string, body: Uint8Array, contentType: string): Promise<void>;
  delete(key: string): Promise<void>;
  /**
   * Stores that can't hand out presigned PUT URLs (Vercel Blob) return a
   * client token the browser uploads with instead.
   */
  clientUploadToken?(key: string, contentType: string, maxBytes: number, expiresIn: number): Promise<string>;
}

function client(endpoint: string): S3Client {
  return new S3Client({
    endpoint,
    region: process.env.S3_REGION ?? "auto",
    // MinIO needs path-style URLs; R2 and AWS accept them too.
    forcePathStyle: process.env.S3_FORCE_PATH_STYLE !== "false",
    credentials: {
      accessKeyId: requiredEnv("S3_ACCESS_KEY_ID"),
      secretAccessKey: requiredEnv("S3_SECRET_ACCESS_KEY"),
    },
  });
}

export function createS3Storage(): AssetStorage {
  const bucket = requiredEnv("S3_BUCKET");
  const endpoint = requiredEnv("S3_ENDPOINT");
  const storage = client(endpoint);
  // Presigned URLs are opened by the browser, so they must be signed for a
  // host it can reach. Only differs from S3_ENDPOINT for a private endpoint
  // (e.g. MinIO on a Docker network).
  const publicEndpoint = process.env.S3_PUBLIC_ENDPOINT;
  const signer = publicEndpoint && publicEndpoint !== endpoint ? client(publicEndpoint) : storage;

  return {
    presignPut: (key, contentType, expiresIn) =>
      getSignedUrl(
        signer,
        new PutObjectCommand({ Bucket: bucket, Key: key, ContentType: contentType }),
        { expiresIn },
      ),

    async stat(key) {
      const head = await storage.send(new HeadObjectCommand({ Bucket: bucket, Key: key }));
      return { size: head.ContentLength ?? 0, etag: head.ETag ?? "" };
    },

    async write(key, body, contentType) {
      await storage.send(
        new PutObjectCommand({ Bucket: bucket, Key: key, Body: body, ContentType: contentType }),
      );
    },

    async delete(key) {
      await storage.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
    },
  };
}

export function publicAssetUrl(key: string): string {
  const baseUrl = requiredEnv("ASSET_PUBLIC_BASE_URL").replace(/\/$/, "");
  return `${baseUrl}/${key}`;
}
