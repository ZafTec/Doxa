import { describe, expect, it, mock } from "bun:test";
import { ApiError } from "@/lib/server/errors";
import { createAssetService } from "./service";
import { MAX_ASSETS_PER_VARIANT } from "./schema";
import type { AssetServiceDeps } from "./service";

const VARIANT_ID = "11111111-1111-1111-1111-111111111111";

function buildService(overrides: Partial<Pick<AssetServiceDeps, "fetch" | "lookup">> = {}) {
  const prisma = {
    itemVariant: { findUnique: mock() },
    asset: {
      count: mock(),
      upsert: mock(),
      findFirst: mock(),
      update: mock(),
      findUnique: mock(),
      findMany: mock().mockResolvedValue([]),
      delete: mock(),
    },
  };
  const storage = {
    presignPut: mock(),
    stat: mock(),
    write: mock(),
    delete: mock(),
  };

  const service = createAssetService({
    prisma: prisma as unknown as AssetServiceDeps["prisma"],
    storage,
    publicUrl: (key) => `https://assets.example.com/${key}`,
    ...overrides,
  });
  return { service, prisma, storage };
}

async function expectStatus(promise: Promise<unknown>, status: number) {
  const err = await promise.then(
    () => null,
    (e: unknown) => e,
  );
  expect(err).toBeInstanceOf(ApiError);
  expect((err as ApiError).status).toBe(status);
}

const presignDto = {
  itemVariantId: VARIANT_ID,
  fileName: "a.jpg",
  contentType: "image/jpeg" as const,
  size: 100,
};

describe("asset service", () => {
  describe("presignUpload", () => {
    it("rejects when the ItemVariant does not exist", async () => {
      const { service, prisma } = buildService();
      prisma.itemVariant.findUnique.mockResolvedValue(null);

      await expectStatus(service.presignUpload(presignDto), 400);
    });

    it("rejects once the variant is at the asset cap", async () => {
      const { service, prisma } = buildService();
      prisma.itemVariant.findUnique.mockResolvedValue({ id: VARIANT_ID });
      prisma.asset.count.mockResolvedValue(MAX_ASSETS_PER_VARIANT);

      await expectStatus(service.presignUpload(presignDto), 400);
    });

    it("signs a key namespaced under the variant", async () => {
      const { service, prisma, storage } = buildService();
      prisma.itemVariant.findUnique.mockResolvedValue({ id: VARIANT_ID });
      prisma.asset.count.mockResolvedValue(0);
      storage.presignPut.mockResolvedValue("https://storage.example.com/signed");

      const ticket = await service.presignUpload(presignDto);

      expect(ticket.uploadUrl).toBe("https://storage.example.com/signed");
      expect(ticket.provider).toBe("s3");
      expect(ticket.key.startsWith(`item-variants/${VARIANT_ID}/`)).toBe(true);
      expect(ticket.headers).toEqual({ "Content-Type": "image/jpeg" });
      expect(storage.presignPut).toHaveBeenCalledWith(ticket.key, "image/jpeg", ticket.expiresIn);
    });
  });

  describe("duplicate photos", () => {
    const hash = "a".repeat(64);

    it("refuses a file the variant already has", async () => {
      const { service, prisma, storage } = buildService();
      prisma.itemVariant.findUnique.mockResolvedValue({ id: VARIANT_ID });
      prisma.asset.count.mockResolvedValue(1);
      prisma.asset.findFirst.mockResolvedValue({ key: "other" });

      await expectStatus(service.presignUpload({ ...presignDto, sha256: hash }), 409);
      expect(storage.presignPut).not.toHaveBeenCalled();
    });

    it("finds a copy among photos saved without a hash", async () => {
      const bytes = new TextEncoder().encode("same photo");
      const { service, prisma } = buildService({ fetch: (async () => new Response(bytes)) as unknown as typeof fetch });
      prisma.itemVariant.findUnique.mockResolvedValue({ id: VARIANT_ID });
      prisma.asset.count.mockResolvedValue(1);
      prisma.asset.findFirst.mockResolvedValue(null);
      prisma.asset.findMany.mockResolvedValue([{ id: "1", key: "old", url: "https://assets.example.com/old" }]);
      prisma.asset.update.mockResolvedValue({});
      const sha256 = new Bun.CryptoHasher("sha256").update(bytes).digest("hex");

      await expectStatus(service.presignUpload({ ...presignDto, sha256 }), 409);
    });
  });

  describe("completeUpload", () => {
    const baseDto = {
      itemVariantId: VARIANT_ID,
      originalName: "a.jpg",
      expectedContentType: "image/jpeg" as const,
      expectedSize: 1234,
    };

    it("rejects a key that does not belong to the variant", async () => {
      const { service, prisma } = buildService();
      prisma.itemVariant.findUnique.mockResolvedValue({ id: VARIANT_ID });

      await expectStatus(
        service.completeUpload({ ...baseDto, key: "item-variants/other-variant/a.jpg" }),
        400,
      );
    });

    it("rejects when the object was never uploaded to storage", async () => {
      const { service, prisma, storage } = buildService();
      prisma.itemVariant.findUnique.mockResolvedValue({ id: VARIANT_ID });
      storage.stat.mockRejectedValue(new Error("NotFound"));

      await expectStatus(
        service.completeUpload({ ...baseDto, key: `item-variants/${VARIANT_ID}/a.jpg` }),
        400,
      );
    });

    it("rejects when the uploaded size does not match what was declared", async () => {
      const { service, prisma, storage } = buildService();
      prisma.itemVariant.findUnique.mockResolvedValue({ id: VARIANT_ID });
      storage.stat.mockResolvedValue({ size: 999, etag: "etag" });

      await expectStatus(
        service.completeUpload({ ...baseDto, key: `item-variants/${VARIANT_ID}/a.jpg` }),
        400,
      );
    });

    it("upserts by key so a repeated completion call is idempotent", async () => {
      const { service, prisma, storage } = buildService();
      prisma.itemVariant.findUnique.mockResolvedValue({ id: VARIANT_ID });
      storage.stat.mockResolvedValue({ size: 1234, etag: "etag" });
      prisma.asset.count.mockResolvedValue(0);
      prisma.asset.upsert.mockResolvedValue({ id: "asset-1" });

      const key = `item-variants/${VARIANT_ID}/a.jpg`;
      await service.completeUpload({ ...baseDto, key });
      await service.completeUpload({ ...baseDto, key });

      expect(prisma.asset.upsert).toHaveBeenCalledTimes(2);
      expect(prisma.asset.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { key },
          create: expect.objectContaining({ url: `https://assets.example.com/${key}` }),
        }),
      );
    });
  });

  describe("importFromUrl", () => {
    const dto = { itemVariantId: VARIANT_ID, url: "https://images.example.com/watch.png" };
    const publicLookup = async () => [{ address: "93.184.216.34", family: 4 }];

    function ready(fetchImpl: typeof fetch) {
      const ctx = buildService({ fetch: fetchImpl, lookup: publicLookup });
      ctx.prisma.itemVariant.findUnique.mockResolvedValue({ id: VARIANT_ID });
      ctx.prisma.asset.count.mockResolvedValue(0);
      return ctx;
    }

    it("refuses to follow a redirect", async () => {
      const { service } = ready(
        mock(async () => new Response(null, { status: 302, headers: { location: "http://10.0.0.1/" } })) as unknown as typeof fetch,
      );

      await expectStatus(service.importFromUrl(dto), 400);
    });

    it("rejects a response that isn't a supported image type", async () => {
      const { service } = ready(
        mock(async () => new Response("<html>", { headers: { "content-type": "text/html" } })) as unknown as typeof fetch,
      );

      await expectStatus(service.importFromUrl(dto), 400);
    });

    it("stores the image and records it under its own key", async () => {
      const bytes = new Uint8Array([1, 2, 3, 4]);
      const { service, prisma, storage } = ready(
        mock(async () => new Response(bytes, { headers: { "content-type": "image/png" } })) as unknown as typeof fetch,
      );
      storage.stat.mockResolvedValue({ size: 4, etag: "etag" });
      prisma.asset.upsert.mockResolvedValue({ id: "asset-1" });

      await service.importFromUrl(dto);

      expect(storage.write).toHaveBeenCalledWith(
        expect.stringMatching(new RegExp(`^item-variants/${VARIANT_ID}/.+\\.png$`)),
        bytes,
        "image/png",
      );
      expect(prisma.asset.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          create: expect.objectContaining({ originalName: "watch.png", size: 4 }),
        }),
      );
    });
  });

  describe("deleteAsset", () => {
    it("404s when the asset does not exist", async () => {
      const { service, prisma } = buildService();
      prisma.asset.findUnique.mockResolvedValue(null);

      await expectStatus(service.deleteAsset("missing"), 404);
    });

    it("deletes the stored object by its key, then the database row", async () => {
      const { service, prisma, storage } = buildService();
      prisma.asset.findUnique.mockResolvedValue({ id: "asset-1", key: "item-variants/x/a.jpg" });
      prisma.asset.delete.mockResolvedValue({ id: "asset-1" });

      await service.deleteAsset("asset-1");

      expect(storage.delete).toHaveBeenCalledWith("item-variants/x/a.jpg");
      expect(prisma.asset.delete).toHaveBeenCalledWith({ where: { id: "asset-1" } });
    });

    it("skips the storage delete for legacy assets with no key", async () => {
      const { service, prisma, storage } = buildService();
      prisma.asset.findUnique.mockResolvedValue({ id: "asset-1", key: null });
      prisma.asset.delete.mockResolvedValue({ id: "asset-1" });

      await service.deleteAsset("asset-1");

      expect(storage.delete).not.toHaveBeenCalled();
    });
  });
});

describe("vercel blob uploads", () => {
  it("hands out a client token instead of a presigned URL", async () => {
    const { createAssetService } = await import("./service");
    const clientUploadToken = mock(async () => "vercel_blob_client_token");
    const service = createAssetService({
      prisma: {
        itemVariant: { findUnique: mock(async () => ({ id: "variant-1" })) },
        asset: { count: mock(async () => 0) },
      } as never,
      storage: {
        presignPut: mock(),
        stat: mock(),
        write: mock(),
        delete: mock(),
        clientUploadToken,
      },
      publicUrl: (key) => `https://store.public.blob.vercel-storage.com/${key}`,
    });
    const ticket = await service.presignUpload({
      itemVariantId: "variant-1",
      fileName: "a.jpg",
      contentType: "image/jpeg",
      size: 100,
    });
    expect(ticket.provider).toBe("vercel-blob");
    expect(ticket.clientToken).toBe("vercel_blob_client_token");
    expect(clientUploadToken).toHaveBeenCalledWith(ticket.key, "image/jpeg", expect.any(Number), ticket.expiresIn);
  });
});
