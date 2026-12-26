/** Delivery fee for a subtotal: free at or above the threshold, when there is one. */
export function deliveryFeeFor(
  settings: { deliveryFee: number; freeDeliveryThreshold: number | null },
  subtotal: number,
): number {
  if (settings.freeDeliveryThreshold !== null && subtotal >= settings.freeDeliveryThreshold) return 0;
  return settings.deliveryFee;
}
