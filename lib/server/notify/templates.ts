import type { OrderStatus, PaymentMethod } from "@/lib/content/commerce";

/**
 * Order notifications. Each template renders to an SMS (short, order number
 * first) and an email. Pure functions: no provider, no database.
 */
export const NOTIFICATION_TEMPLATES = [
  "ORDER_PLACED",
  "ORDER_CONFIRMED",
  "ORDER_OUT_FOR_DELIVERY",
  "ORDER_DELIVERED",
  "ORDER_CANCELLED",
] as const;
export type NotificationTemplate = (typeof NOTIFICATION_TEMPLATES)[number];

export const NOTIFICATION_TEMPLATE_LABELS: Record<NotificationTemplate, string> = {
  ORDER_PLACED: "Order placed",
  ORDER_CONFIRMED: "Order confirmed",
  ORDER_OUT_FOR_DELIVERY: "Out for delivery",
  ORDER_DELIVERED: "Delivered",
  ORDER_CANCELLED: "Cancelled",
};

/** The notification each order status sends when an order reaches it. */
export const TEMPLATE_FOR_STATUS: Record<OrderStatus, NotificationTemplate> = {
  PENDING: "ORDER_PLACED",
  CONFIRMED: "ORDER_CONFIRMED",
  OUT_FOR_DELIVERY: "ORDER_OUT_FOR_DELIVERY",
  DELIVERED: "ORDER_DELIVERED",
  CANCELLED: "ORDER_CANCELLED",
};

export type OrderMessageContext = {
  storeName: string;
  number: string;
  firstName: string;
  /** Already formatted, e.g. "ETB 13,000". */
  total: string;
  paymentMethod: PaymentMethod;
  paid: boolean;
  /** The shopper's private order page. */
  orderUrl: string;
  /** Already formatted, e.g. "Fri 18 – Sat 19 Dec". */
  deliveryWindow: string | null;
  storePhone: string | null;
  /** Optional message staff wrote for the customer with this change. */
  staffMessage: string | null;
};

export type RenderedEmail = { subject: string; text: string; html: string };

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** The one-line news for each template, shared by SMS and email. */
function headline(t: NotificationTemplate, c: OrderMessageContext): string {
  switch (t) {
    case "ORDER_PLACED":
      return `We received order ${c.number} (${c.total}).`;
    case "ORDER_CONFIRMED":
      return c.deliveryWindow
        ? `Order ${c.number} is confirmed. Expected delivery: ${c.deliveryWindow}.`
        : `Order ${c.number} is confirmed and being prepared.`;
    case "ORDER_OUT_FOR_DELIVERY":
      return `Order ${c.number} is out for delivery.`;
    case "ORDER_DELIVERED":
      return `Order ${c.number} was delivered. Thank you for shopping with ${c.storeName}.`;
    case "ORDER_CANCELLED":
      return `Order ${c.number} was cancelled.`;
  }
}

/** A second sentence where the template needs one. */
function detail(t: NotificationTemplate, c: OrderMessageContext): string | null {
  switch (t) {
    case "ORDER_PLACED":
      return c.paymentMethod === "BANK_TRANSFER" && !c.paid
        ? `Use ${c.number} as the reference for your bank transfer.`
        : "We'll call you to confirm delivery.";
    case "ORDER_OUT_FOR_DELIVERY":
      return c.paymentMethod === "CASH_ON_DELIVERY" && !c.paid ? `Please have ${c.total} ready.` : null;
    case "ORDER_CANCELLED":
      return c.paid ? "We'll contact you about your refund." : null;
    default:
      return null;
  }
}

const SUBJECTS: Record<NotificationTemplate, (n: string) => string> = {
  ORDER_PLACED: (n) => `Order ${n} received`,
  ORDER_CONFIRMED: (n) => `Order ${n} confirmed`,
  ORDER_OUT_FOR_DELIVERY: (n) => `Order ${n} is out for delivery`,
  ORDER_DELIVERED: (n) => `Order ${n} delivered`,
  ORDER_CANCELLED: (n) => `Order ${n} cancelled`,
};

export function renderSms(t: NotificationTemplate, c: OrderMessageContext): string {
  const parts = [`${c.storeName}: ${headline(t, c)}`, detail(t, c), c.staffMessage, `Track: ${c.orderUrl}`];
  return parts.filter(Boolean).join(" ");
}

export function renderEmail(t: NotificationTemplate, c: OrderMessageContext): RenderedEmail {
  const lines = [headline(t, c), detail(t, c), c.staffMessage].filter((l): l is string => Boolean(l));
  const help = c.storePhone ? `Questions? Call ${c.storePhone} and give your order number.` : null;
  const text = [
    `Hi ${c.firstName},`,
    "",
    ...lines,
    "",
    `Order number: ${c.number}`,
    "Keep this number. With your phone number, it's how you find this order again.",
    "",
    `See your order: ${c.orderUrl}`,
    ...(help ? ["", help] : []),
    "",
    c.storeName,
  ].join("\n");
  const html = `<p>Hi ${escapeHtml(c.firstName)},</p>
${lines.map((l) => `<p>${escapeHtml(l)}</p>`).join("\n")}
<p style="margin:24px 0 4px;color:#71717a;font-size:12px;letter-spacing:.08em;text-transform:uppercase">Order number</p>
<p style="margin:0 0 4px;font-family:ui-monospace,Menlo,monospace;font-size:28px;font-weight:600;letter-spacing:.08em">${escapeHtml(c.number)}</p>
<p style="margin:0 0 24px;color:#71717a;font-size:13px">Keep this number. With your phone number, it's how you find this order again.</p>
<p><a href="${escapeHtml(c.orderUrl)}">See your order</a></p>
${help ? `<p style="color:#71717a;font-size:13px">${escapeHtml(help)}</p>` : ""}
<p>${escapeHtml(c.storeName)}</p>`;
  return { subject: `${c.storeName}: ${SUBJECTS[t](c.number)}`, text, html };
}
