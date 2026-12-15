import "server-only";
import { cookies } from "next/headers";
import type { AdminRole } from "@/prisma/generated/enums";
import type { AdminUserModel as AdminUser } from "@/prisma/generated/models";
import { db } from "@/lib/server/db";
import { forbidden, unauthorized } from "@/lib/server/errors";
import { ACCESS_TOKEN_COOKIE } from "./cookie";
import { verifyToken } from "./token";

/**
 * Re-reads the AdminUser row on every request instead of trusting the token,
 * so revoking access or changing a role takes effect on the admin's next
 * request rather than only at token expiry.
 */
export async function getCurrentAdmin(): Promise<AdminUser | null> {
  const token = (await cookies()).get(ACCESS_TOKEN_COOKIE)?.value;
  if (!token) return null;

  const payload = await verifyToken(token);
  if (!payload) return null;

  const admin = await db().adminUser.findUnique({ where: { id: payload.sub } });
  if (!admin || !isSessionCurrent(admin, payload.iat)) return null;
  return admin;
}

/**
 * A password change signs out every session issued before it. Tokens carry
 * `iat` in whole seconds, so allow the second the change happened in (the
 * session that changed the password is re-issued right after).
 */
export function isSessionCurrent(
  admin: Pick<AdminUser, "passwordChangedAt">,
  issuedAt: number | undefined,
): boolean {
  if (!admin.passwordChangedAt) return true;
  if (issuedAt === undefined) return false;
  return issuedAt >= Math.floor(admin.passwordChangedAt.getTime() / 1000);
}

/** Throws 401 when signed out, 403 when the admin's role isn't in `roles`. */
export async function requireAdmin(...roles: AdminRole[]): Promise<AdminUser> {
  const admin = await getCurrentAdmin();
  if (!admin) throw unauthorized();
  if (roles.length > 0 && !roles.includes(admin.role)) {
    throw forbidden("Insufficient role for this action");
  }
  return admin;
}

export const requireEditor = () => requireAdmin("SUPER_ADMIN", "EDITOR");
export const requireSuperAdmin = () => requireAdmin("SUPER_ADMIN");
