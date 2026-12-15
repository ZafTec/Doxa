import "server-only";
import { requireAdmin } from "@/lib/server/auth/session";
import type { CurrentAdmin } from "./types";

export const authApi = {
  /** The signed-in admin, from the request's session cookie. Throws a 401 ApiError when signed out. */
  me: async (): Promise<CurrentAdmin> => {
    const admin = await requireAdmin();
    return {
      id: admin.id,
      email: admin.email,
      name: admin.name,
      role: admin.role,
      hasPassword: admin.passwordHash !== null,
    };
  },
};
