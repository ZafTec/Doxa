import { jwtVerify, SignJWT } from "jose";
import { requiredEnv } from "@/lib/server/env";
import { sessionDays } from "./cookie";

export type JwtPayload = {
  sub: string;
  email: string;
  /** Issued-at, seconds since epoch. */
  iat?: number;
};

function secretKey(): Uint8Array {
  return new TextEncoder().encode(requiredEnv("JWT_SECRET"));
}

/** HS256, same algorithm the NestJS API used, so existing sessions stay valid. */
export async function issueToken(admin: { id: string; email: string }): Promise<string> {
  return new SignJWT({ email: admin.email })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(admin.id)
    .setIssuedAt()
    .setExpirationTime(`${sessionDays()}d`)
    .sign(secretKey());
}

/** Returns the payload for a valid, unexpired token, or null. */
export async function verifyToken(token: string): Promise<JwtPayload | null> {
  try {
    const { payload } = await jwtVerify(token, secretKey(), { algorithms: ["HS256"] });
    if (typeof payload.sub !== "string" || typeof payload.email !== "string") return null;
    return {
      sub: payload.sub,
      email: payload.email,
      ...(typeof payload.iat === "number" ? { iat: payload.iat } : {}),
    };
  } catch {
    return null;
  }
}
