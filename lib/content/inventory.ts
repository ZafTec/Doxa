export type StockReason = "ORDER" | "ORDER_CANCELLED" | "ADJUSTMENT" | "EDIT";

export const STOCK_REASON_LABELS: Record<StockReason, string> = {
  ORDER: "Order",
  ORDER_CANCELLED: "Order cancelled",
  ADJUSTMENT: "Adjusted",
  EDIT: "Edited",
};
