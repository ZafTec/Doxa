import { describe, expect, test } from "bun:test";
import { formatDeliveryWindow, normalizeOrderNumber } from "./order-number";

describe("normalizeOrderNumber", () => {
  test("accepts the usual ways people type it", () => {
    for (const input of ["DX-HGV7F5", "dx-hgv7f5", " dx hgv7f5 ", "HGV7F5", "DXHGV7F5", "DX–HGV 7F5"]) {
      expect(normalizeOrderNumber(input)).toBe("DX-HGV7F5");
    }
  });

  test("rejects wrong lengths and characters the store never uses", () => {
    expect(normalizeOrderNumber("")).toBeNull();
    expect(normalizeOrderNumber("DX-HGV7F")).toBeNull();
    expect(normalizeOrderNumber("DX-HGV7F55")).toBeNull();
    expect(normalizeOrderNumber("DX-HGO7F5")).toBeNull(); // O is never used
    expect(normalizeOrderNumber("DX-HG17F5")).toBeNull(); // nor 1
  });
});

describe("formatDeliveryWindow", () => {
  test("one day, a range in one month, and across months", () => {
    expect(formatDeliveryWindow(null, null)).toBeNull();
    expect(formatDeliveryWindow("2026-12-18T00:00:00.000Z", null)).toBe("Fri 18 Dec");
    expect(formatDeliveryWindow("2026-12-18T00:00:00.000Z", "2026-12-18T00:00:00.000Z")).toBe("Fri 18 Dec");
    expect(formatDeliveryWindow("2026-12-18T00:00:00.000Z", "2026-12-19T00:00:00.000Z")).toBe("Fri 18 – Sat 19 Dec");
    expect(formatDeliveryWindow("2026-12-31T00:00:00.000Z", "2027-01-02T00:00:00.000Z")).toBe(
      "Thu 31 Dec – Sat 2 Jan",
    );
  });
});
