import { createHash } from "node:crypto";

/** The caller's IP as Vercel (or any proxy in front of us) reports it. */
export function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

/**
 * A one-way, salted key for an IP, so rate limit rows never hold a raw
 * address. The salt is the session secret when set.
 */
export function hashIp(ip: string, salt = process.env.JWT_SECRET ?? "doxa"): string {
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex").slice(0, 32);
}
