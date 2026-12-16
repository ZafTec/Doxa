import type { OrderStatus, PaymentMethod, PaymentStatus } from "@/lib/content/commerce";

export type OrderLineDto = {
  id: string;
  variantId: string | null;
  itemId: string | null;
  brand: string;
  name: string;
  color: string;
  image: string | null;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
};

export type OrderEventDto = {
  id: string;
  type: string;
  message: string;
  actor: string | null;
  status: OrderStatus | null;
  customerVisible: boolean;
  createdAt: string;
};

/** One entry on the customer's timeline. No staff names. */
export type CustomerTimelineEventDto = {
  id: string;
  type: string;
  status: OrderStatus | null;
  message: string;
  createdAt: string;
};

export type NotificationLogDto = {
  id: string;
  orderId: string | null;
  orderNumber: string | null;
  template: string;
  channel: "SMS" | "EMAIL";
  recipient: string;
  subject: string | null;
  body: string;
  status: "LOGGED" | "SENT" | "FAILED";
  provider: string;
  error: string | null;
  createdAt: string;
};

/** What the shopper sees on their private order page. */
export type GuestOrderDto = {
  number: string;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  currency: string;
  customerName: string;
  phone: string;
  city: string;
  subcity: string;
  addressLine: string;
  subtotal: number;
  deliveryFee: number;
  total: number;
  lines: OrderLineDto[];
  /** Calendar days as ISO strings (UTC midnight), or null when not set. */
  deliveryWindowStart: string | null;
  deliveryWindowEnd: string | null;
  /** Customer-facing history, oldest first. */
  timeline: CustomerTimelineEventDto[];
  createdAt: string;
};

/** Full order for staff. */
export type AdminOrderDto = GuestOrderDto & {
  id: string;
  email: string | null;
  notes: string | null;
  events: OrderEventDto[];
  notifications: NotificationLogDto[];
  updatedAt: string;
};

export type AdminOrderListItemDto = {
  id: string;
  number: string;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  customerName: string;
  phone: string;
  subcity: string;
  total: number;
  itemCount: number;
  createdAt: string;
};
