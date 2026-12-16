import { describe, expect, test } from "bun:test";
import { enforceRateLimit } from "./rate-limit";
import { hashIp } from "./request";

function fakeDb() {
  const hits: Array<{ key: string; createdAt: Date }> = [];
  return {
    hits,
    db: {
      rateLimitHit: {
        count: async ({ where }: { where: { key: string; createdAt: { gt: Date } } }) =>
          hits.filter((h) => h.key === where.key && h.createdAt > where.createdAt.gt).length,
        create: async ({ data }: { data: { key: string; createdAt: Date } }) => hits.push(data),
        deleteMany: async () => ({ count: 0 }),
      },
    } as never,
  };
}

const rule = { name: "t", limit: 2, windowMs: 60_000, message: "slow down" };

describe("rate limit", () => {
  test("allows up to the limit inside the window, then 429", async () => {
    const { db } = fakeDb();
    const t0 = new Date("2026-12-16T10:00:00Z");
    await enforceRateLimit(db, rule, "k", t0);
    await enforceRateLimit(db, rule, "k", new Date(t0.getTime() + 1000));
    await expect(enforceRateLimit(db, rule, "k", new Date(t0.getTime() + 2000))).rejects.toMatchObject({ status: 429 });
    // Another key is unaffected.
    await enforceRateLimit(db, rule, "other", new Date(t0.getTime() + 2000));
    // After the window the first key is free again.
    await enforceRateLimit(db, rule, "k", new Date(t0.getTime() + 61_500));
  });

  test("ip hashes are salted and don't contain the address", () => {
    const h = hashIp("196.188.1.2", "salt");
    expect(h).not.toContain("196");
    expect(h).toHaveLength(32);
    expect(hashIp("196.188.1.2", "other")).not.toBe(h);
  });
});
