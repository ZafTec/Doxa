import { z } from "zod";

export const createItemSchema = z.object({
  brand: z.string().trim().min(1).max(120),
  categoryId: z.string().min(1),
  description: z.string().trim().min(1).max(2000),
});

export const updateItemSchema = createItemSchema.partial().extend({
  isDemo: z.boolean().optional(),
});

const variantFields = {
  name: z.string().trim().min(1).max(160),
  description: z.string().trim().max(4000),
  price: z.coerce.number().int().min(0).max(1_000_000_000),
  color: z.string().trim().min(1).max(60),
  stockQuantity: z.coerce.number().int().min(0).max(1_000_000),
};

export const createItemVariantSchema = z.object({
  itemId: z.string(),
  ...variantFields,
  name: variantFields.name.optional(),
  description: variantFields.description.optional(),
});

export const updateItemVariantSchema = z.object(variantFields).partial();

const csv = z
  .string()
  .optional()
  .transform((s) => s?.split(",").map((part) => part.trim()).filter(Boolean));

export const getItemQuerySchema = z.object({
  category: csv,
  brand: csv,
  q: z.string().trim().max(100).optional(),
  pageSize: z.coerce.number().int().min(1).max(100).optional(),
  pageNumber: z.coerce.number().int().min(0).optional(),
});

export type CreateItemDto = z.infer<typeof createItemSchema>;
/** Parsed list query; every field optional so server components can pass a partial one. */
export type ItemQueryDto = {
  category?: string[];
  brand?: string[];
  /** Free-text search over brand, item description and variant name/color. */
  q?: string;
  pageSize?: number;
  pageNumber?: number;
};
export type CreateItemVariantDto = z.infer<typeof createItemVariantSchema>;
export type UpdateItemDto = z.infer<typeof updateItemSchema>;
export type UpdateItemVariantDto = z.infer<typeof updateItemVariantSchema>;
