import { describe, expect, it } from "bun:test";
import { priceLines, type VariantForPricing } from "./pricing";

const variant = (id: string, price: number, stockQuantity: number): VariantForPricing => ({
  id,
  itemId: `item-${id}`,
  name: `Watch ${id}`,
  color: "Black",
  price,
  stockQuantity,
  item: { brand: "Sample" },
  assets: [{ url: `https://img/${id}.jpg` }],
});

const settings = { deliveryFee: 20_000, freeDeliveryThreshold: 1_000_000 };

describe("order pricing", () => {
  it("uses database prices and adds delivery", () => {
    const quote = priceLines([{ variantId: "a", quantity: 2 }], [variant("a", 150_000, 5)], settings);
    expect(quote.subtotal).toBe(300_000);
    expect(quote.deliveryFee).toBe(20_000);
    expect(quote.total).toBe(320_000);
    expect(quote.ok).toBe(true);
  });

  it("makes delivery free at the threshold", () => {
    const quote = priceLines([{ variantId: "a", quantity: 1 }], [variant("a", 1_000_000, 1)], settings);
    expect(quote.deliveryFee).toBe(0);
  });

  it("merges duplicate lines before checking stock", () => {
    const quote = priceLines(
      [
        { variantId: "a", quantity: 2 },
        { variantId: "a", quantity: 2 },
      ],
      [variant("a", 100, 3)],
      settings,
    );
    expect(quote.lines).toHaveLength(1);
    expect(quote.lines[0].problem).toBe("not_enough_stock");
    expect(quote.ok).toBe(false);
  });

  it("flags missing and sold-out variants", () => {
    const quote = priceLines(
      [
        { variantId: "gone", quantity: 1 },
        { variantId: "b", quantity: 1 },
      ],
      [variant("b", 100, 0)],
      settings,
    );
    expect(quote.lines.map((l) => l.problem)).toEqual(["missing", "out_of_stock"]);
    expect(quote.ok).toBe(false);
  });
});
