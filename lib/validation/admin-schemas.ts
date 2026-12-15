import { z } from "zod";
import { parseMajorToMinor } from "@/lib/util/money";
import { emailSchema } from "./schemas";

export const createItemSchema = z.object({
  brand: z.string().trim().min(1, "Brand is required"),
  categoryId: z.string().min(1, "Category is required"),
  description: z.string().trim().min(1, "Description is required"),
});

/** Typed in birr ("3950" or "3,950.50"), stored as integer santim. */
export const birrAmountSchema = z.string().transform((value, ctx) => {
  const minor = parseMajorToMinor(value);
  if (minor === null) {
    ctx.addIssue({ code: "custom", message: "Enter an amount in birr, like 3950 or 3950.50" });
    return z.NEVER;
  }
  return minor;
});

export const optionalBirrAmountSchema = z.string().transform((value, ctx) => {
  if (value.trim() === "") return null;
  const minor = parseMajorToMinor(value);
  if (minor === null) {
    ctx.addIssue({ code: "custom", message: "Enter an amount in birr, or leave it empty" });
    return z.NEVER;
  }
  return minor;
});

export const itemVariantFormSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(160),
  description: z.string().trim().max(4000),
  color: z.string().trim().min(1, "Color is required").max(60),
  price: birrAmountSchema,
  stockQuantity: z.coerce.number().int("Whole numbers only").min(0, "Stock must be 0 or more"),
});


export const createCategorySchema = z.object({
  name: z.string().trim().min(1, "Name is required"),
});

export const passwordField = z.string().min(10, "Use at least 10 characters").max(200);

export const createAdminUserSchema = z.object({
  email: emailSchema,
  name: z.string().optional(),
  role: z.enum(["SUPER_ADMIN", "EDITOR"]),
  password: z
    .string()
    .max(200)
    .refine((v) => v === "" || v.length >= 10, "Use at least 10 characters, or leave it empty for Google only")
    .transform((v) => (v === "" ? undefined : v)),
});

export const loginSchema = z.object({
  email: z.string().trim().min(1, "Enter your email"),
  password: z.string().min(1, "Enter your password"),
});

export const setupFormSchema = z.object({
  token: z.string().trim().min(1, "Paste the setup token from the deployment's environment"),
  email: emailSchema,
  name: z.string().optional(),
  password: passwordField,
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().optional(),
    newPassword: passwordField,
    confirmPassword: z.string(),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    message: "The two passwords don't match",
    path: ["confirmPassword"],
  });
