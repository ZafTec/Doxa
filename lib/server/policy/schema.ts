import { z } from "zod";

export const updatePolicySchema = z.object({
  title: z.string().trim().min(1).max(120),
  body: z.string().trim().min(1).max(20_000),
  isDraft: z.boolean(),
});

export type UpdatePolicyDto = z.infer<typeof updatePolicySchema>;
