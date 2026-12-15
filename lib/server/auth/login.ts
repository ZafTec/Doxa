import type { PrismaClient } from "@/prisma/generated/client";
import type { AdminUserModel as AdminUser } from "@/prisma/generated/models";
import { dummyPasswordHash, verifyPassword } from "./password";

type Db = Pick<PrismaClient, "adminUser">;

export const MAX_FAILED_LOGINS = 5;
export const LOCKOUT_MINUTES = 15;

export type PasswordLoginResult =
  | { ok: true; admin: AdminUser }
  | { ok: false; reason: "invalid" | "locked"; lockedUntil?: Date };

/**
 * Email + password sign-in. Every failure looks the same to the caller
 * ("invalid") unless the account is locked, and an unknown email still pays
 * for a full scrypt check so response time doesn't reveal which emails exist.
 */
export async function loginWithPassword(
  prisma: Db,
  email: string,
  password: string,
  now = new Date(),
): Promise<PasswordLoginResult> {
  const admin = await prisma.adminUser.findUnique({ where: { email: email.trim().toLowerCase() } });

  if (!admin || !admin.passwordHash) {
    await verifyPassword(password, await dummyPasswordHash());
    return { ok: false, reason: "invalid" };
  }

  if (admin.lockedUntil && admin.lockedUntil > now) {
    return { ok: false, reason: "locked", lockedUntil: admin.lockedUntil };
  }

  const valid = await verifyPassword(password, admin.passwordHash);
  if (!valid) {
    const attempts = admin.failedLoginAttempts + 1;
    const lock = attempts >= MAX_FAILED_LOGINS;
    await prisma.adminUser.update({
      where: { id: admin.id },
      data: {
        failedLoginAttempts: lock ? 0 : attempts,
        lockedUntil: lock ? new Date(now.getTime() + LOCKOUT_MINUTES * 60_000) : null,
      },
    });
    return lock
      ? { ok: false, reason: "locked", lockedUntil: new Date(now.getTime() + LOCKOUT_MINUTES * 60_000) }
      : { ok: false, reason: "invalid" };
  }

  const updated = await prisma.adminUser.update({
    where: { id: admin.id },
    data: { failedLoginAttempts: 0, lockedUntil: null, lastLoginAt: now },
  });
  return { ok: true, admin: updated };
}
