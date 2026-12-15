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
  createdAt: string;
};

/** Full order for staff. */
export type AdminOrderDto = GuestOrderDto & {
  id: string;
  email: string | null;
  notes: string | null;
  events: OrderEventDto[];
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
