import type { PrismaClient } from "@/prisma/generated/client";
import type { AdminUserModel as AdminUser } from "@/prisma/generated/models";
import type { GoogleProfile } from "./google";

type Db = Pick<PrismaClient, "adminUser">;

/**
 * Admins are an allowlist: a Google sign-in only succeeds if the email
 * already exists as an AdminUser row. Returns null so the OAuth callback can
 * redirect with a friendly error instead of a raw 401.
 */
export async function validateGoogleAdmin(
  prisma: Db,
  profile: GoogleProfile,
): Promise<AdminUser | null> {
  const admin = await prisma.adminUser.findUnique({ where: { email: profile.email } });
  if (!admin) return null;

  return prisma.adminUser.update({
    where: { id: admin.id },
    data: {
      googleId: profile.googleId,
      name: admin.name ?? profile.name,
      lastLoginAt: new Date(),
    },
  });
}
