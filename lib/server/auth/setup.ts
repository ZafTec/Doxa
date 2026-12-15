import type { PrismaClient } from "@/prisma/generated/client";
import { gone, notFound, unauthorized } from "@/lib/server/errors";
import { hashPassword, safeEqual } from "./password";

type Db = Pick<PrismaClient, "adminUser">;

/**
 * Setup is open only while the environment has a token and no super admin
 * can sign in with a password yet (a super admin seeded for Google sign-in
 * only, via BOOTSTRAP_ADMIN_EMAIL, can still set their password here).
 */
export async function setupAvailability(prisma: Db): Promise<"open" | "not_configured" | "done"> {
  if (!process.env.SETUP_TOKEN) return "not_configured";
  const superAdmins = await prisma.adminUser.count({
    where: { role: "SUPER_ADMIN", passwordHash: { not: null } },
  });
  return superAdmins > 0 ? "done" : "open";
}

/**
 * Creates the first, protected super admin with a password (or gives the
 * seeded one a password). Needs the one-time SETUP_TOKEN from the
 * deployment's environment, and closes for good once any super admin has a
 * password; more admins are added from the admin panel after that.
 */
export async function createFirstSuperAdmin(
  prisma: Db,
  input: { token: string; email: string; name?: string; password: string },
) {
  const state = await setupAvailability(prisma);
  if (state === "not_configured") throw notFound("Setup is not configured");
  if (state === "done") throw gone("Setup is already complete. Sign in instead.");
  if (!safeEqual(input.token, process.env.SETUP_TOKEN as string)) throw unauthorized("Setup token is wrong");

  const passwordHash = await hashPassword(input.password);
  return prisma.adminUser.upsert({
    where: { email: input.email },
    update: { role: "SUPER_ADMIN", isProtected: true, passwordHash, name: input.name },
    create: {
      email: input.email,
      name: input.name,
      role: "SUPER_ADMIN",
      isProtected: true,
      passwordHash,
    },
  });
}
