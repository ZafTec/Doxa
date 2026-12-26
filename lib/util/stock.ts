/** Shopper-facing stock state. Pure, so the storefront and tests share it. */
export type StockLevel = "in_stock" | "low" | "sold_out";

export const DEFAULT_LOW_STOCK_THRESHOLD = 3;

export function stockLevel(quantity: number, threshold: number): StockLevel {
  if (quantity <= 0) return "sold_out";
  if (quantity <= threshold) return "low";
  return "in_stock";
}

/** "In stock", "Only 2 left", "Sold out". The exact count is only shown when it's low. */
export function stockLabel(quantity: number, threshold: number): string {
  const level = stockLevel(quantity, threshold);
  if (level === "sold_out") return "Sold out";
  if (level === "low") return quantity === 1 ? "Only 1 left" : `Only ${quantity} left`;
  return "In stock";
}

/** Stock across every variant of an item, ignoring negative leftovers. */
export function totalStock(variants: Array<{ stockQuantity: number }>): number {
  return variants.reduce((sum, v) => sum + Math.max(0, v.stockQuantity), 0);
}

/** Colour bands for stock counts, set in Store settings. A count below a limit takes its colour. */
export type StockBands = {
  stockRedBelow: number;
  stockOrangeBelow: number;
  stockYellowBelow: number;
};

export const DEFAULT_STOCK_BANDS: StockBands = { stockRedBelow: 3, stockOrangeBelow: 10, stockYellowBelow: 15 };

/** Text colour for a stock count, or undefined when there's plenty. Always pair it with the number or words. */
export function stockToneClass(quantity: number, bands: StockBands): string | undefined {
  if (quantity < bands.stockRedBelow) return "text-danger!";
  if (quantity < bands.stockOrangeBelow) return "text-stock-orange!";
  if (quantity < bands.stockYellowBelow) return "text-stock-yellow!";
  return undefined;
}
