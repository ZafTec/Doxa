import { z } from "zod";
import {
  ADDIS_ABABA_SUBCITIES,
  MAX_LINE_QUANTITY,
  MAX_ORDER_LINES,
  ORDER_STATUSES,
  PAYMENT_METHODS,
  PAYMENT_STATUSES,
  normalizeEthiopianPhone,
} from "@/lib/content/commerce";
import { normalizeOrderNumber } from "@/lib/util/order-number";

export const orderLinesSchema = z
  .array(
    z.object({
      variantId: z.string().min(1).max(64),
      quantity: z.number().int().min(1).max(MAX_LINE_QUANTITY),
    }),
  )
  .min(1, "Your bag is empty")
  .max(MAX_ORDER_LINES);

export const quoteOrderSchema = z.object({ lines: orderLinesSchema });

export const phoneSchema = z
  .string()
  .trim()
  .max(30)
  .transform((value, ctx) => {
    const phone = normalizeEthiopianPhone(value);
    if (!phone) {
      ctx.addIssue({ code: "custom", message: "Enter an Ethiopian mobile number, like 0911 234 567" });
      return z.NEVER;
    }
    return phone;
  });

export const createOrderSchema = z
  .object({
  lines: orderLinesSchema,
  customerName: z.string().trim().min(2, "Enter your name").max(120),
  phone: phoneSchema,
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email()
    .max(320)
    .optional()
    .or(z.literal(""))
    .transform((v) => (v ? v : undefined)),
  subcity: z.enum(ADDIS_ABABA_SUBCITIES),
  addressLine: z.string().trim().min(3, "Tell us where to deliver").max(300),
  notes: z
    .string()
    .trim()
    .max(500)
    .optional()
    .transform((v) => (v ? v : undefined)),
  paymentMethod: z.enum(PAYMENT_METHODS),
  /** The unticked "email me new arrivals" box. Needs an email. */
  newsletterOptIn: z.boolean().optional().default(false),
  /** Honeypot: real shoppers never see or fill this field. */
  website: z.string().max(0).optional(),
  })
  .refine((v) => !v.newsletterOptIn || v.email, {
    message: "Add your email to get the newsletter",
    path: ["email"],
  });

export const listOrdersQuerySchema = z.object({
  status: z.enum(ORDER_STATUSES).optional(),
  q: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).optional(),
});

const calendarDay = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use a date like 2026-12-18");

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v ? v : undefined));

export const updateOrderSchema = z
  .object({
    status: z.enum(ORDER_STATUSES).optional(),
    paymentStatus: z.enum(PAYMENT_STATUSES).optional(),
    /** Internal staff note, never shown to the customer. */
    note: optionalText(1000),
    /** Shown on the customer's timeline and added to the notification. */
    customerMessage: optionalText(500),
    /** Set or clear (null) the delivery window. */
    deliveryWindow: z
      .object({ start: calendarDay, end: calendarDay.optional() })
      .refine((w) => !w.end || w.end >= w.start, { message: "The window must end on or after its first day", path: ["end"] })
      .nullable()
      .optional(),
  })
  .refine(
    (v) => v.status || v.paymentStatus || v.note || v.customerMessage || v.deliveryWindow !== undefined,
    "Nothing to update",
  );

export const trackOrderSchema = z.object({
  number: z
    .string()
    .max(40)
    .transform((value, ctx) => {
      const number = normalizeOrderNumber(value);
      if (!number) {
        ctx.addIssue({ code: "custom", message: "Order numbers look like DX-7K3F9Q" });
        return z.NEVER;
      }
      return number;
    }),
  phone: phoneSchema,
});

export type OrderLineInput = z.infer<typeof orderLinesSchema>[number];
export type CreateOrderDto = z.infer<typeof createOrderSchema>;
export type ListOrdersQuery = z.infer<typeof listOrdersQuerySchema>;
export type UpdateOrderDto = z.infer<typeof updateOrderSchema>;
