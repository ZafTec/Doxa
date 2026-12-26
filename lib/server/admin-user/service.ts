import type { PrismaClient } from "@/prisma/generated/client";
import { conflict, forbidden, notFound } from "@/lib/server/errors";
import { hashPassword } from "@/lib/server/auth/password";
import { toAdminUserDto } from "./dto";
import type { CreateAdminUserDto, UpdateAdminUserRoleDto } from "./schema";

import type { AdminRole } from "@/prisma/generated/enums";

type Db = Pick<PrismaClient, "adminUser">;

/** Super admins are only listed to super admins. */
export async function listAdminUsers(prisma: Db, viewerRole: AdminRole) {
  const rows = await prisma.adminUser.findMany({
    ...(viewerRole === "SUPER_ADMIN" ? {} : { where: { role: { not: "SUPER_ADMIN" } } }),
    orderBy: { createdAt: "asc" },
  });
  return rows.map(toAdminUserDto);
}

export async function createAdminUser(prisma: Db, data: CreateAdminUserDto) {
  const existing = await prisma.adminUser.findUnique({ where: { email: data.email } });
  if (existing) throw conflict("An admin with that email already exists");
  const { password, ...rest } = data;
  const admin = await prisma.adminUser.create({
    data: { ...rest, ...(password ? { passwordHash: await hashPassword(password) } : {}) },
  });
  return toAdminUserDto(admin);
}

/** Super admin sets or resets another admin's password (signs that admin out everywhere). */
export async function setAdminPassword(
  prisma: Db,
  id: string,
  currentAdminId: string,
  password: string,
) {
  if (id === currentAdminId) throw forbidden("Use your account page to change your own password");
  const admin = await assertExists(prisma, id);
  if (admin.isProtected) throw forbidden("A protected admin changes their own password");
  const updated = await prisma.adminUser.update({
    where: { id },
    data: {
      passwordHash: await hashPassword(password),
      passwordChangedAt: new Date(),
      failedLoginAttempts: 0,
      lockedUntil: null,
    },
  });
  return toAdminUserDto(updated);
}

async function assertExists(prisma: Db, id: string) {
  const admin = await prisma.adminUser.findUnique({ where: { id } });
  if (!admin) throw notFound("Admin user not found");
  return admin;
}

export async function updateAdminUserRole(
  prisma: Db,
  id: string,
  currentAdminId: string,
  data: UpdateAdminUserRoleDto,
) {
  if (id === currentAdminId) throw forbidden("Cannot change your own role");
  const admin = await assertExists(prisma, id);
  if (admin.isProtected) throw forbidden("This admin is protected and cannot be modified");
  return toAdminUserDto(await prisma.adminUser.update({ where: { id }, data }));
}

export async function removeAdminUser(prisma: Db, id: string, currentAdminId: string) {
  if (id === currentAdminId) throw forbidden("Cannot remove your own admin access");
  const admin = await assertExists(prisma, id);
  if (admin.isProtected) throw forbidden("This admin is protected and cannot be removed");
  await prisma.adminUser.delete({ where: { id } });
}
