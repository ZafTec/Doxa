import { z } from "zod";

export const createItemSchema = z.object({
  brand: z.string(),
  categoryId: z.string(),
  description: z.string(),
});

export const createItemVariantSchema = z.object({
  itemId: z.string(),
  price: z.coerce.number().int().min(0),
  color: z.string(),
  stockQuantity: z.coerce.number().int().min(0),
});

const csv = z
  .string()
  .optional()
  .transform((s) => s?.split(",").map((part) => part.trim()).filter(Boolean));

export const getItemQuerySchema = z.object({
  category: csv,
  brand: csv,
  pageSize: z.coerce.number().int().min(1).max(100).optional(),
  pageNumber: z.coerce.number().int().min(0).optional(),
});

export type CreateItemDto = z.infer<typeof createItemSchema>;
/** Parsed list query; every field optional so server components can pass a partial one. */
export type ItemQueryDto = {
  category?: string[];
  brand?: string[];
  pageSize?: number;
  pageNumber?: number;
};
export type CreateItemVariantDto = z.infer<typeof createItemVariantSchema>;
