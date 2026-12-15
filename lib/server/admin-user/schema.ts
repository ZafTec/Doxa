import { z } from "zod";
import { MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH } from "@/lib/server/auth/password";

export const emailSchema = z.string().trim().toLowerCase().email();

export const passwordSchema = z
  .string()
  .min(MIN_PASSWORD_LENGTH, `Use at least ${MIN_PASSWORD_LENGTH} characters`)
  .max(MAX_PASSWORD_LENGTH);

export const createAdminUserSchema = z.object({
  email: emailSchema,
  name: z.string().trim().max(120).optional(),
  role: z.enum(["SUPER_ADMIN", "EDITOR"]).default("EDITOR"),
  /** Optional: without one the admin signs in with Google only. */
  password: passwordSchema.optional(),
});

export const updateAdminUserRoleSchema = z.object({
  role: z.enum(["SUPER_ADMIN", "EDITOR"]),
});

export const setAdminPasswordSchema = z.object({
  password: passwordSchema,
});

export const changeOwnPasswordSchema = z.object({
  currentPassword: z.string().max(MAX_PASSWORD_LENGTH).optional(),
  newPassword: passwordSchema,
});

export const passwordLoginSchema = z.object({
  email: z.string().trim().toLowerCase().max(320),
  password: z.string().min(1).max(MAX_PASSWORD_LENGTH),
});

export const setupSchema = z.object({
  token: z.string().min(1).max(500),
  email: emailSchema,
  name: z.string().trim().max(120).optional(),
  password: passwordSchema,
});

export type CreateAdminUserDto = z.infer<typeof createAdminUserSchema>;
export type UpdateAdminUserRoleDto = z.infer<typeof updateAdminUserRoleSchema>;
