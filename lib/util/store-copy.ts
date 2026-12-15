import type { StoreSettingsDto } from "@/lib/server/settings/dto";
import type { PaymentMethod } from "@/lib/content/commerce";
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

const PAYMENT_PHRASES: Record<PaymentMethod, string> = {
  CASH_ON_DELIVERY: "pay on delivery",
  BANK_TRANSFER: "pay by bank transfer",
};

/** "Pay on delivery or by bank transfer", "Pay on delivery", ... */
export function paymentSummary(settings: StoreSettingsDto): string {
  const methods = enabledPaymentMethods(settings);
  if (methods.length === 0) return "";
  const first = PAYMENT_PHRASES[methods[0]];
  const sentence =
    methods.length === 1 ? first : `${first} or ${PAYMENT_PHRASES[methods[1]].replace(/^pay /, "")}`;
  return sentence.charAt(0).toUpperCase() + sentence.slice(1);
}
