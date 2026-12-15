import { describe, expect, it } from "bun:test";
import { normalizeEthiopianPhone } from "./commerce";

describe("Ethiopian phone numbers", () => {
  it("normalizes the usual ways people type them", () => {
    for (const input of ["0911 234 567", "+251911234567", "251911234567", "911234567", "0911-234-567"]) {
      expect(normalizeEthiopianPhone(input)).toBe("+251911234567");
    }
    expect(normalizeEthiopianPhone("0712345678")).toBe("+251712345678");
  });

  it("rejects landlines, short numbers and other countries", () => {
    for (const input of ["0111234567", "09123", "+14155550100", "phone"]) {
      expect(normalizeEthiopianPhone(input)).toBeNull();
    }
  });
});
