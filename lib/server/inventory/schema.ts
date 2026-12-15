import { z } from "zod";

export const STOCK_FILTERS = ["all", "low", "out"] as const;
export type StockFilter = (typeof STOCK_FILTERS)[number];

export const adjustStockSchema = z
  .object({
    /** "add" changes stock by `amount` (negative to remove), "set" replaces it after a count. */
    mode: z.enum(["add", "set"]),
    amount: z.number().int().min(-1_000_000).max(1_000_000),
    note: z
      .string()
      .trim()
      .max(200)
      .optional()
      .nullable()
      .transform((v) => (v ? v : null)),
  })
  .refine((v) => v.mode === "add" || v.amount >= 0, { message: "Stock can't be below 0", path: ["amount"] })
  .refine((v) => v.mode === "set" || v.amount !== 0, { message: "Enter a change other than 0", path: ["amount"] });

export const listInventoryQuerySchema = z.object({
  filter: z.enum(STOCK_FILTERS).optional().catch(undefined),
  q: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).max(10_000).optional().catch(undefined),
});

export type AdjustStockDto = z.infer<typeof adjustStockSchema>;
export type ListInventoryQuery = z.infer<typeof listInventoryQuerySchema>;
