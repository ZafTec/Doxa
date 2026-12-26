import { createHash } from "node:crypto";
import type { PrismaClient } from "@/prisma/generated/client";
import { badRequest, conflict, notFound } from "@/lib/server/errors";
import { assetKeyBelongsToVariant, buildAssetKey } from "./key";
import type { AssetStorage } from "./storage";
import { assertPublicHttpUrl, type LookupFn } from "./url-guard";
import {
  isAllowedImageContentType,
  MAX_ASSETS_PER_VARIANT,
  MAX_IMAGE_SIZE,
  PRESIGN_EXPIRES_IN_SECONDS,
  type CompleteAssetUploadDto,
  type ImportAssetFromUrlDto,
  type PresignAssetUploadDto,
} from "./schema";

const URL_FETCH_TIMEOUT_MS = 15_000;
const DUPLICATE_MESSAGE = "This photo is already on this colour";

const hashOf = (body: Uint8Array) => createHash("sha256").update(body).digest("hex");

type Db = Pick<PrismaClient, "asset" | "itemVariant">;

export type AssetServiceDeps = {
  prisma: Db;
  storage: AssetStorage;
  publicUrl: (key: string) => string;
  /** Injectable for tests; defaults to the system resolver. */
  lookup?: LookupFn;
  fetch?: typeof fetch;
};

async function readBodyWithLimit(response: Response, maxBytes: number): Promise<Uint8Array> {
  const tooLarge = () => badRequest(`Image exceeds maximum size of ${maxBytes} bytes`);
  const reader = response.body?.getReader();
  if (!reader) {
    const buffer = new Uint8Array(await response.arrayBuffer());
    if (buffer.length > maxBytes) throw tooLarge();
    return buffer;
  }

  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.length;
    if (total > maxBytes) {
      await reader.cancel();
      throw tooLarge();
    }
    chunks.push(value);
  }

  const body = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.length;
  }
  return body;
}

export function createAssetService({
  prisma,
  storage,
  publicUrl,
  lookup,
  fetch: fetchImpl = fetch,
}: AssetServiceDeps) {
  async function requireItemVariant(itemVariantId: string) {
    const itemVariant = await prisma.itemVariant.findUnique({ where: { id: itemVariantId } });
    if (!itemVariant) throw badRequest("Invalid ItemVariant ID");
    return itemVariant;
  }

  async function enforceAssetCapacity(itemVariantId: string) {
    const existingCount = await prisma.asset.count({ where: { itemVariantId } });
    if (existingCount >= MAX_ASSETS_PER_VARIANT) {
      throw badRequest(`A variant may have at most ${MAX_ASSETS_PER_VARIANT} images`);
    }
  }

  /** Is this exact file already on the variant? `ownKey` lets a retried upload match itself. */
  async function isDuplicate(itemVariantId: string, hash: string, size: number, ownKey?: string) {
    const same = await prisma.asset.findFirst({ where: { itemVariantId, sha256: hash } });
    if (same) return same.key !== ownKey;

    // Photos saved before hashes existed: compare the ones that are the same size.
    const older = await prisma.asset.findMany({ where: { itemVariantId, sha256: null, size, key: { not: null } } });
    for (const asset of older) {
      if (asset.key === ownKey) continue;
      const response = await fetchImpl(asset.url).catch(() => null);
      if (!response?.ok) continue;
      const found = hashOf(new Uint8Array(await response.arrayBuffer()));
      if (found !== hash) continue;
      await prisma.asset.update({ where: { id: asset.id }, data: { sha256: found } }).catch(() => {});
      return true;
    }
    return false;
  }

  async function upsertAssetRecord(record: {
    itemVariantId: string;
    key: string;
    originalName: string;
    contentType: string;
    size: number;
    etag: string;
    sha256?: string;
    url?: string;
  }) {
    const url = record.url ?? publicUrl(record.key);
    const existingCount = await prisma.asset.count({
      where: { itemVariantId: record.itemVariantId },
    });

    return prisma.asset.upsert({
      where: { key: record.key },
      create: {
        key: record.key,
        url,
        originalName: record.originalName,
        contentType: record.contentType,
        size: record.size,
        etag: record.etag,
        sha256: record.sha256,
        position: existingCount,
        itemVariantId: record.itemVariantId,
      },
      update: {
        url,
        originalName: record.originalName,
        contentType: record.contentType,
        size: record.size,
        etag: record.etag,
      },
    });
  }

  return {
    async presignUpload(dto: PresignAssetUploadDto) {
      await requireItemVariant(dto.itemVariantId);
      await enforceAssetCapacity(dto.itemVariantId);
      if (dto.sha256 && (await isDuplicate(dto.itemVariantId, dto.sha256, dto.size))) {
        throw conflict(DUPLICATE_MESSAGE);
      }

      const key = buildAssetKey(dto.itemVariantId, dto.contentType);

      if (storage.clientUploadToken) {
        const clientToken = await storage.clientUploadToken(
          key,
          dto.contentType,
          MAX_IMAGE_SIZE,
          PRESIGN_EXPIRES_IN_SECONDS,
        );
        return {
          key,
          provider: "vercel-blob" as const,
          uploadUrl: "",
          clientToken,
          expiresIn: PRESIGN_EXPIRES_IN_SECONDS,
          headers: { "Content-Type": dto.contentType },
        };
      }

      const uploadUrl = await storage.presignPut(key, dto.contentType, PRESIGN_EXPIRES_IN_SECONDS);

      return {
        key,
        provider: "s3" as const,
        uploadUrl,
        expiresIn: PRESIGN_EXPIRES_IN_SECONDS,
        headers: { "Content-Type": dto.contentType },
      };
    },

    async completeUpload(dto: CompleteAssetUploadDto) {
      await requireItemVariant(dto.itemVariantId);

      if (!assetKeyBelongsToVariant(dto.key, dto.itemVariantId)) {
        throw badRequest("Object key does not belong to this ItemVariant");
      }

      const stat = await storage.stat(dto.key).catch(() => null);
      if (!stat) {
        throw badRequest("Uploaded object not found - it may have expired or never uploaded");
      }
      if (stat.size !== dto.expectedSize) {
        throw badRequest(
          `Uploaded object size (${stat.size}) does not match expected size (${dto.expectedSize})`,
        );
      }

      // Two copies queued together both pass the check before upload.
      if (dto.sha256 && (await isDuplicate(dto.itemVariantId, dto.sha256, stat.size, dto.key))) {
        await storage.delete(dto.key);
        throw conflict(DUPLICATE_MESSAGE);
      }

      return upsertAssetRecord({
        sha256: dto.sha256,
        itemVariantId: dto.itemVariantId,
        key: dto.key,
        originalName: dto.originalName,
        contentType: dto.expectedContentType,
        size: stat.size,
        etag: stat.etag,
        url: stat.url,
      });
    },

    async importFromUrl(dto: ImportAssetFromUrlDto) {
      await requireItemVariant(dto.itemVariantId);
      await enforceAssetCapacity(dto.itemVariantId);

      const sourceUrl = await assertPublicHttpUrl(dto.url, lookup);

      let response: Response;
      try {
        response = await fetchImpl(sourceUrl, {
          // Never follow redirects: a URL that passed the SSRF guard could
          // otherwise 3xx to an internal address at fetch time.
          redirect: "manual",
          signal: AbortSignal.timeout(URL_FETCH_TIMEOUT_MS),
        });
      } catch {
        throw badRequest("Could not fetch the image URL");
      }
      // Some runtimes surface a manual redirect as `opaqueredirect`, others
      // return the raw 3xx response; reject both.
      if (response.type === "opaqueredirect" || (response.status >= 300 && response.status < 400)) {
        throw badRequest("URL must not redirect");
      }
      if (!response.ok) {
        throw badRequest(`Image URL responded with status ${response.status}`);
      }

      const contentType = response.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase();
      if (!contentType || !isAllowedImageContentType(contentType)) {
        throw badRequest("URL did not return a supported image type (JPEG, PNG, WebP, or AVIF)");
      }

      const contentLength = Number(response.headers.get("content-length"));
      if (Number.isFinite(contentLength) && contentLength > MAX_IMAGE_SIZE) {
        throw badRequest(`Image exceeds maximum size of ${MAX_IMAGE_SIZE} bytes`);
      }

      const body = await readBodyWithLimit(response, MAX_IMAGE_SIZE);

      const hash = hashOf(body);
      if (await isDuplicate(dto.itemVariantId, hash, body.length)) throw conflict(DUPLICATE_MESSAGE);

      const key = buildAssetKey(dto.itemVariantId, contentType);
      await storage.write(key, body, contentType);
      const stat = await storage.stat(key);

      let lastSegment = "";
      try {
        lastSegment = decodeURIComponent(sourceUrl.pathname.split("/").filter(Boolean).pop() ?? "");
      } catch {
        // Malformed percent-encoding in the source path; fall back below.
      }

      return upsertAssetRecord({
        itemVariantId: dto.itemVariantId,
        key,
        originalName: lastSegment || "image",
        contentType,
        size: stat.size,
        etag: stat.etag,
        sha256: hash,
        url: stat.url,
      });
    },

    async listAssetsForVariant(itemVariantId: string) {
      await requireItemVariant(itemVariantId);
      return prisma.asset.findMany({ where: { itemVariantId }, orderBy: { position: "asc" } });
    },

    async assetUrlsForVariant(itemVariantId: string): Promise<string[]> {
      await requireItemVariant(itemVariantId);
      const assets = await prisma.asset.findMany({
        where: { itemVariantId },
        orderBy: { position: "asc" },
        select: { url: true },
      });
      return assets.map((asset) => asset.url);
    },

    async deleteAsset(assetId: string) {
      const asset = await prisma.asset.findUnique({ where: { id: assetId } });
      if (!asset) throw notFound("Asset not found");

      if (asset.key) await storage.delete(asset.key);
      await prisma.asset.delete({ where: { id: assetId } });

      return { message: "Asset deleted" };
    },
  };
}

export type AssetService = ReturnType<typeof createAssetService>;
