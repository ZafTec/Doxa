import type { PrismaClient } from "@/prisma/generated/client";
import { forbidden, notFound } from "@/lib/server/errors";
import type { CreateAdminUserDto, UpdateAdminUserRoleDto } from "./schema";

type Db = Pick<PrismaClient, "adminUser">;

export function listAdminUsers(prisma: Db) {
  return prisma.adminUser.findMany({ orderBy: { createdAt: "asc" } });
}

export function createAdminUser(prisma: Db, data: CreateAdminUserDto) {
  return prisma.adminUser.create({ data });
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
  return prisma.adminUser.update({ where: { id }, data });
}

export async function removeAdminUser(prisma: Db, id: string, currentAdminId: string) {
  if (id === currentAdminId) throw forbidden("Cannot remove your own admin access");
  const admin = await assertExists(prisma, id);
  if (admin.isProtected) throw forbidden("This admin is protected and cannot be removed");
  await prisma.adminUser.delete({ where: { id } });
}
