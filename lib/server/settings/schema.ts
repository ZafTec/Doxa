import { z } from "zod";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .nullable()
    .transform((v) => (v ? v : null));

export const updateStoreSettingsSchema = z.object({
  deliveryFee: z.number().int().min(0).max(100_000_000),
  freeDeliveryThreshold: z.number().int().min(0).max(1_000_000_000).nullable(),
  deliveryArea: z.string().trim().min(1).max(120),
  deliveryEstimate: optionalText(200),
  cashOnDeliveryEnabled: z.boolean(),
  bankTransferEnabled: z.boolean(),
  bankTransferInstructions: optionalText(2000),
  contactPhone: optionalText(40),
  contactEmail: z
    .string()
    .trim()
    .email()
    .max(320)
    .optional()
    .nullable()
    .or(z.literal(""))
    .transform((v) => (v ? v : null)),
  lowStockThreshold: z.number().int().min(0).max(1000),
  stockRedBelow: z.number().int().min(0).max(1000),
  stockOrangeBelow: z.number().int().min(0).max(1000),
  stockYellowBelow: z.number().int().min(0).max(1000),
});

export type UpdateStoreSettingsDto = z.infer<typeof updateStoreSettingsSchema>;
