import { z } from "zod";
import { NEWSLETTER_SOURCES, SUBSCRIBER_STATUSES } from "@/lib/content/newsletter";

export const emailSchema = z.string().trim().toLowerCase().email("Enter a valid email address").max(320);

/** Public sign-up forms. Checkout and contact opt-ins go through their own routes. */
export const subscribeSchema = z.object({
  email: emailSchema,
  source: z.enum(["FOOTER", "NEWSLETTER_PAGE", "CONTACT_PAGE"]).default("NEWSLETTER_PAGE"),
  /** Honeypot. */
  website: z.string().max(0).optional(),
});

export const unsubscribeSchema = z.union([
  z.object({ token: z.string().trim().min(10).max(100) }),
  z.object({ email: emailSchema, website: z.string().max(0).optional() }),
]);

export const listSubscribersQuerySchema = z.object({
  status: z.enum(SUBSCRIBER_STATUSES).optional(),
  source: z.enum(NEWSLETTER_SOURCES).optional(),
  q: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).optional(),
});

export type SubscribeDto = z.infer<typeof subscribeSchema>;
export type ListSubscribersQuery = z.infer<typeof listSubscribersQuerySchema>;
