/**
 * Client-safe commerce vocabulary shared by the storefront, the admin panel
 * and the order API.
 */

export const ADDIS_ABABA_SUBCITIES = [
  "Addis Ketema",
  "Akaky Kaliti",
  "Arada",
  "Bole",
  "Gullele",
  "Kirkos",
  "Kolfe Keranio",
  "Lemi Kura",
  "Lideta",
  "Nifas Silk-Lafto",
  "Yeka",
] as const;

export type Subcity = (typeof ADDIS_ABABA_SUBCITIES)[number];

export const PAYMENT_METHODS = ["CASH_ON_DELIVERY", "BANK_TRANSFER"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  CASH_ON_DELIVERY: "Pay on delivery",
  BANK_TRANSFER: "Bank transfer",
};

export const ORDER_STATUSES = [
  "PENDING",
  "CONFIRMED",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "CANCELLED",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  PENDING: "Received",
  CONFIRMED: "Confirmed",
  OUT_FOR_DELIVERY: "Out for delivery",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
};

export const PAYMENT_STATUSES = ["UNPAID", "PAID", "REFUNDED"] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  UNPAID: "Unpaid",
  PAID: "Paid",
  REFUNDED: "Refunded",
};

export const MAX_ORDER_LINES = 20;
export const MAX_LINE_QUANTITY = 20;

/**
 * Normalizes an Ethiopian mobile number to +2519XXXXXXXX / +2517XXXXXXXX.
 * Accepts 09.., 07.., 9.., 7.., 2519.., +2519.. with spaces or dashes.
 * Returns null when it isn't one.
 */
/** "+251911234567" -> "+251 91 123 4567" for display. */
export function formatEthiopianPhone(phone: string): string {
  const m = /^\+251(\d{2})(\d{3})(\d{4})$/.exec(phone);
  return m ? `+251 ${m[1]} ${m[2]} ${m[3]}` : phone;
}

export function normalizeEthiopianPhone(input: string): string | null {
  const digits = input.replace(/[\s\-().]/g, "");
  const match = /^(?:\+?251|0)?([79]\d{8})$/.exec(digits);
  return match ? `+251${match[1]}` : null;
}
