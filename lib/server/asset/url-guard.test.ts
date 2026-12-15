import { beforeEach, describe, expect, it, mock } from "bun:test";
import { ApiError } from "@/lib/server/errors";
import { assertPublicHttpUrl } from "./url-guard";

type LookupAddress = { address: string; family: number };

const lookup = mock<(hostname: string) => Promise<LookupAddress[]>>();

async function expectBadRequest(promise: Promise<unknown>) {
  const err = await promise.then(
    () => null,
    (e: unknown) => e,
  );
  expect(err).toBeInstanceOf(ApiError);
  expect((err as ApiError).status).toBe(400);
}

describe("assertPublicHttpUrl", () => {
  beforeEach(() => {
    lookup.mockReset();
  });

  it("accepts a URL that resolves to a public address", async () => {
    lookup.mockResolvedValue([{ address: "93.184.216.34", family: 4 }]);

    const url = await assertPublicHttpUrl("https://example.com/image.jpg", lookup);

    expect(url.hostname).toBe("example.com");
  });

  it("rejects a non-http(s) protocol before ever touching DNS", async () => {
    await expectBadRequest(assertPublicHttpUrl("ftp://example.com/x.jpg", lookup));
    expect(lookup).not.toHaveBeenCalled();
  });

  it("rejects a malformed URL", async () => {
    await expectBadRequest(assertPublicHttpUrl("not a url", lookup));
  });

  it("rejects literal loopback hostnames without needing DNS", async () => {
    await expectBadRequest(assertPublicHttpUrl("http://localhost/x.jpg", lookup));
    expect(lookup).not.toHaveBeenCalled();
  });

  it("rejects decimal-obfuscated loopback IPv4 literals", async () => {
    // 2130706433 == 127.0.0.1
    await expectBadRequest(assertPublicHttpUrl("http://2130706433/x.jpg", lookup));
  });

  it("rejects shorthand loopback IPv4 literals", async () => {
    await expectBadRequest(assertPublicHttpUrl("http://127.1/x.jpg", lookup));
  });

  it("rejects a hostname that DNS-resolves to a private address", async () => {
    lookup.mockResolvedValue([{ address: "10.0.0.5", family: 4 }]);

    await expectBadRequest(assertPublicHttpUrl("https://internal.example.com/x.jpg", lookup));
  });

  it("rejects if any resolved address (multi-A-record) is private", async () => {
    lookup.mockResolvedValue([
      { address: "93.184.216.34", family: 4 },
      { address: "192.168.1.1", family: 4 },
    ]);

    await expectBadRequest(assertPublicHttpUrl("https://example.com/x.jpg", lookup));
  });

  it("rejects IPv6 loopback and link-local resolutions", async () => {
    lookup.mockResolvedValue([{ address: "::1", family: 6 }]);
    await expectBadRequest(assertPublicHttpUrl("https://example.com/x.jpg", lookup));

    lookup.mockResolvedValue([{ address: "fe80::1", family: 6 }]);
    await expectBadRequest(assertPublicHttpUrl("https://example.com/x.jpg", lookup));
  });

  it("rejects cloud metadata addresses", async () => {
    await expectBadRequest(assertPublicHttpUrl("http://169.254.169.254/latest", lookup));
  });

  it("rejects when DNS resolution fails", async () => {
    lookup.mockRejectedValue(new Error("ENOTFOUND"));

    await expectBadRequest(assertPublicHttpUrl("https://nowhere.invalid/x.jpg", lookup));
  });
});
