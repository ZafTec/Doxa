import "server-only";
import { listAdminUsers } from "@/lib/server/admin-user/service";
import { requireSuperAdmin } from "@/lib/server/auth/session";
import { db } from "@/lib/server/db";
import type { AdminUser } from "./types";

export const adminUsersApi = {
  /** SUPER_ADMIN only. */
  list: async (): Promise<AdminUser[]> => {
    await requireSuperAdmin();
    return listAdminUsers(db());
  },
};
