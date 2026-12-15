import { z } from "zod";

export const createCategorySchema = z.object({
  name: z.string().trim().min(1),
});

export type CreateCategoryDto = z.infer<typeof createCategorySchema>;
