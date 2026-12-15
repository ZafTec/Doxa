import { api } from "../client";
import type { OrderLineInput } from "@/lib/server/order/schema";
import type { Quote } from "@/lib/server/order/pricing";
import type { AdminOrderDto } from "@/lib/server/order/dto";
import type { StoreSettingsDto } from "@/lib/server/settings/dto";
import type { OrderStatus, PaymentMethod, PaymentStatus, Subcity } from "@/lib/content/commerce";

export type { Quote, QuoteLine } from "@/lib/server/order/pricing";
export type { StoreSettingsDto } from "@/lib/server/settings/dto";
import type { AdjustStockDto } from "@/lib/server/inventory/schema";
import type { StockMovementDto } from "@/lib/server/inventory/service";
import type { PolicyDto } from "@/lib/server/policy/service";
import type { UpdatePolicyDto } from "@/lib/server/policy/schema";

export type PlaceOrderPayload = {
  lines: OrderLineInput[];
  customerName: string;
  phone: string;
  email?: string;
  subcity: Subcity;
  addressLine: string;
  notes?: string;
  paymentMethod: PaymentMethod;
  website?: string;
};

/** Browser calls for checkout, order tracking and the admin store screens. */
export const storeClientApi = {
  quote: (lines: OrderLineInput[]) => api.post<Quote>("/order/quote", { lines }),

  placeOrder: (payload: PlaceOrderPayload) =>
    api.post<{ number: string; accessToken: string }>("/order", payload),

  track: (payload: { number: string; phone: string }) =>
    api.post<{ number: string; accessToken: string }>("/order/track", payload),

  updateOrder: (id: string, payload: { status?: OrderStatus; paymentStatus?: PaymentStatus; note?: string }) =>
    api.patch<AdminOrderDto>(`/admin/order/${id}`, payload),

  updateSettings: (payload: StoreSettingsDto) => api.put<StoreSettingsDto>("/settings", payload),

  loadDemo: () => api.post<{ items: number; variants: number }>("/demo"),

  removeDemo: () => api.delete<{ items: number }>("/demo"),

  contact: (payload: { name: string; email: string; subject: string; message: string; website?: string }) =>
    api.post<{ ok: true }>("/contact", payload),

  subscribe: (payload: { email: string; website?: string }) => api.post<{ ok: true }>("/newsletter", payload),

  adjustStock: (variantId: string, payload: AdjustStockDto) =>
    api.patch<{ variantId: string; itemId: string; stock: number }>(`/admin/inventory/${variantId}`, payload),

  stockHistory: (variantId: string) => api.get<StockMovementDto[]>(`/admin/inventory/${variantId}`),

  updatePolicy: (slug: string, payload: UpdatePolicyDto) =>
    api.put<PolicyDto>(`/admin/policy/${slug.toLowerCase()}`, payload),

  resetPolicy: (slug: string) => api.delete<PolicyDto>(`/admin/policy/${slug.toLowerCase()}`),

  setMessageHandled: (id: string, handled: boolean) =>
    api.patch<{ ok: true }>(`/admin/message/${id}`, { handled }),
};
