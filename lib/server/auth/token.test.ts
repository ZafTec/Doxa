import { beforeAll, describe, expect, it } from "bun:test";
import { SignJWT } from "jose";
import { issueToken, verifyToken } from "./token";

beforeAll(() => {
  process.env.JWT_SECRET = "test-secret-not-for-real-use";
});

describe("session tokens", () => {
  it("round-trips the admin id and email", async () => {
    const token = await issueToken({ id: "admin-1", email: "a@example.com" });

    expect(await verifyToken(token)).toMatchObject({ sub: "admin-1", email: "a@example.com" });
  });

  it("rejects a token signed with another secret", async () => {
    const forged = await new SignJWT({ email: "a@example.com" })
      .setProtectedHeader({ alg: "HS256" })
      .setSubject("admin-1")
      .sign(new TextEncoder().encode("some-other-secret"));

    expect(await verifyToken(forged)).toBeNull();
  });

  it("rejects an expired token", async () => {
    const expired = await new SignJWT({ email: "a@example.com" })
      .setProtectedHeader({ alg: "HS256" })
      .setSubject("admin-1")
      .setExpirationTime(Math.floor(Date.now() / 1000) - 60)
      .sign(new TextEncoder().encode(process.env.JWT_SECRET));

    expect(await verifyToken(expired)).toBeNull();
  });

  it("rejects garbage", async () => {
    expect(await verifyToken("not-a-jwt")).toBeNull();
  });
});
