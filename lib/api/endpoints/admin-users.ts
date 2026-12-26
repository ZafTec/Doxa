import "server-only";
import { listAdminUsers } from "@/lib/server/admin-user/service";
import { requireEditor } from "@/lib/server/auth/session";
import { db } from "@/lib/server/db";
import type { AdminUser } from "./types";

export const adminUsersApi = {
  /** Any admin; super admins are left out for everyone below them. */
  list: async (): Promise<AdminUser[]> => {
    const admin = await requireEditor();
    return listAdminUsers(db(), admin.role);
  },
};
