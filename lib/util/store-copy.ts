import type { StoreSettingsDto } from "@/lib/server/settings/dto";
import { PAYMENT_METHOD_LABELS, type PaymentMethod } from "@/lib/content/commerce";
import { formatPrice } from "./money";

/** Payment methods the store currently accepts, in display order. */
export function enabledPaymentMethods(settings: StoreSettingsDto): PaymentMethod[] {
  const methods: PaymentMethod[] = [];
  if (settings.cashOnDeliveryEnabled) methods.push("CASH_ON_DELIVERY");
  if (settings.bankTransferEnabled) methods.push("BANK_TRANSFER");
  return methods;
}

/** "Delivery in Addis Ababa: ETB 150, free from ETB 10,000" - only facts from settings. */
export function deliverySummary(settings: StoreSettingsDto): string {
  const fee =
    settings.deliveryFee === 0 ? "free" : formatPrice(settings.deliveryFee);
  const free =
    settings.deliveryFee > 0 && settings.freeDeliveryThreshold !== null
      ? `, free from ${formatPrice(settings.freeDeliveryThreshold)}`
      : "";
  return `Delivery in ${settings.deliveryArea}: ${fee}${free}`;
}

export function paymentSummary(settings: StoreSettingsDto): string {
  const methods = enabledPaymentMethods(settings).map((m) => PAYMENT_METHOD_LABELS[m].toLowerCase());
  if (methods.length === 0) return "";
  return methods.length === 1 ? `${capitalize(methods[0])}` : `${capitalize(methods[0])} or ${methods[1]}`;
}

function capitalize(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
