import { afterEach, describe, expect, it } from "bun:test";
import { getPayloadFromClientToken } from "@vercel/blob/client";
import { blobPublicUrl, createBlobStorage } from "./blob-storage";

const FAKE_TOKEN = "vercel_blob_rw_AbCdEf123_not-a-real-secret";

afterEach(() => {
  delete process.env.BLOB_READ_WRITE_TOKEN;
});

describe("vercel blob storage", () => {
  it("builds the public URL from the store id in the token", () => {
    process.env.BLOB_READ_WRITE_TOKEN = FAKE_TOKEN;
    expect(blobPublicUrl("assets/v1/a.jpg")).toBe(
      "https://abcdef123.public.blob.vercel-storage.com/assets/v1/a.jpg",
    );
  });

  it("issues a client token locked to one pathname, type and size", async () => {
    process.env.BLOB_READ_WRITE_TOKEN = FAKE_TOKEN;
    const storage = createBlobStorage();
    const token = await storage.clientUploadToken!("assets/v1/a.jpg", "image/jpeg", 1024, 600);
    const payload = getPayloadFromClientToken(token);
    expect(payload.pathname).toBe("assets/v1/a.jpg");
    expect(payload.allowedContentTypes).toEqual(["image/jpeg"]);
    expect(payload.maximumSizeInBytes).toBe(1024);
    expect(payload.addRandomSuffix).toBe(false);
  });
});
