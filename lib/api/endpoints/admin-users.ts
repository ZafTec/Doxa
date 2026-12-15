import "server-only";
import { listAdminUsers } from "@/lib/server/admin-user/service";
import { requireSuperAdmin } from "@/lib/server/auth/session";
import { db } from "@/lib/server/db";
import type { AdminUser } from "./types";

function toAdminUser(row: Awaited<ReturnType<typeof listAdminUsers>>[number]): AdminUser {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    role: row.role,
    lastLoginAt: row.lastLoginAt?.toISOString() ?? null,
    isProtected: row.isProtected,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export const adminUsersApi = {
  /** SUPER_ADMIN only - throws a 403 ApiError for editors. */
  list: async (): Promise<AdminUser[]> => {
    await requireSuperAdmin();
    return (await listAdminUsers(db())).map(toAdminUser);
  },
};
