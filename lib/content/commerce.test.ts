import { describe, expect, it } from "bun:test";
import { formatEthiopianPhone, normalizeEthiopianPhone } from "./commerce";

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

describe("phone display", () => {
  it("groups the digits", () => {
    expect(formatEthiopianPhone("+251911234567")).toBe("+251 91 123 4567");
    expect(formatEthiopianPhone("weird")).toBe("weird");
  });
});
