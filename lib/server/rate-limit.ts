import type { PrismaClient } from "@/prisma/generated/client";
import { tooManyRequests } from "@/lib/server/errors";

type Db = Pick<PrismaClient, "rateLimitHit">;

export type RateLimitRule = {
  /** Bucket name, e.g. "contact". */
  name: string;
  /** Most hits allowed inside the window. */
  limit: number;
  windowMs: number;
  message: string;
};

export const RATE_LIMITS = {
  contact: { name: "contact", limit: 5, windowMs: 60 * 60 * 1000, message: "You've sent a few messages already. Please try again in an hour." },
  newsletter: { name: "newsletter", limit: 10, windowMs: 60 * 60 * 1000, message: "Too many sign-ups from this connection. Please try again later." },
  track: { name: "track", limit: 20, windowMs: 60 * 60 * 1000, message: "Too many lookups from this connection. Please try again in an hour, or contact us with your order number." },
  unsubscribe: { name: "unsubscribe", limit: 20, windowMs: 60 * 60 * 1000, message: "Too many requests. Please try again later." },
} satisfies Record<string, RateLimitRule>;

/** Rows older than this are deleted as new hits come in. */
const RETENTION_MS = 24 * 60 * 60 * 1000;

/**
 * Sliding-window limit kept in Postgres, so it holds across serverless
 * instances. Records the hit, then throws 429 when the window is over the
 * limit. `key` should already be hashed (see hashIp).
 */
export async function enforceRateLimit(prisma: Db, rule: RateLimitRule, key: string, now = new Date()): Promise<void> {
  const bucket = `${rule.name}:${key}`;
  const since = new Date(now.getTime() - rule.windowMs);
  const recent = await prisma.rateLimitHit.count({ where: { key: bucket, createdAt: { gt: since } } });
  if (recent >= rule.limit) throw tooManyRequests(rule.message);
  await prisma.rateLimitHit.create({ data: { key: bucket, createdAt: now } });
  // Cheap housekeeping: roughly one request in twenty prunes old rows.
  if (Math.random() < 0.05) {
    await prisma.rateLimitHit.deleteMany({ where: { createdAt: { lt: new Date(now.getTime() - RETENTION_MS) } } });
  }
}
