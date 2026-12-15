import type { AdminUserModel as AdminUser } from "@/prisma/generated/models";

/** What the API returns for an admin: never the password hash or lockout internals. */
export type AdminUserDto = {
  id: string;
  email: string;
  name: string | null;
  role: AdminUser["role"];
  lastLoginAt: string | null;
  isProtected: boolean;
  hasPassword: boolean;
  hasGoogle: boolean;
  createdAt: string;
  updatedAt: string;
};

export function toAdminUserDto(admin: AdminUser): AdminUserDto {
  return {
    id: admin.id,
    email: admin.email,
    name: admin.name,
    role: admin.role,
    lastLoginAt: admin.lastLoginAt?.toISOString() ?? null,
    isProtected: admin.isProtected,
    hasPassword: admin.passwordHash !== null,
    hasGoogle: admin.googleId !== null,
    createdAt: admin.createdAt.toISOString(),
    updatedAt: admin.updatedAt.toISOString(),
  };
}
