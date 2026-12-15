import { describe, expect, test } from "bun:test";
import { stockLabel, stockLevel, totalStock } from "./stock";

describe("stockLevel", () => {
  test("sold out at zero or below", () => {
    expect(stockLevel(0, 3)).toBe("sold_out");
    expect(stockLevel(-2, 3)).toBe("sold_out");
  });
  test("low at or under the threshold", () => {
    expect(stockLevel(1, 3)).toBe("low");
    expect(stockLevel(3, 3)).toBe("low");
  });
  test("in stock above the threshold", () => {
    expect(stockLevel(4, 3)).toBe("in_stock");
  });
  test("threshold 0 never shows low", () => {
    expect(stockLevel(1, 0)).toBe("in_stock");
  });
});

describe("stockLabel", () => {
  test("labels", () => {
    expect(stockLabel(0, 3)).toBe("Sold out");
    expect(stockLabel(1, 3)).toBe("Only 1 left");
    expect(stockLabel(2, 3)).toBe("Only 2 left");
    expect(stockLabel(12, 3)).toBe("In stock");
  });
});

test("totalStock ignores negatives", () => {
  expect(totalStock([{ stockQuantity: 2 }, { stockQuantity: -1 }, { stockQuantity: 3 }])).toBe(5);
});
