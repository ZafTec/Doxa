import type { PrismaClient } from "@/prisma/generated/client";
import { gone, notFound, unauthorized } from "@/lib/server/errors";
import { hashPassword, safeEqual } from "./password";

type Db = Pick<PrismaClient, "adminUser">;

/** Setup is open only while the environment has a token and no super admin exists yet. */
export async function setupAvailability(prisma: Db): Promise<"open" | "not_configured" | "done"> {
  if (!process.env.SETUP_TOKEN) return "not_configured";
  const superAdmins = await prisma.adminUser.count({ where: { role: "SUPER_ADMIN" } });
  return superAdmins > 0 ? "done" : "open";
}

/**
 * Creates the first, protected super admin. Needs the one-time SETUP_TOKEN
 * from the deployment's environment, and closes for good once any super
 * admin exists, so it can't be used to add a second one later.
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
