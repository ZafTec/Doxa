import { describe, expect, it } from "bun:test";
import { formatPrice, minorToMajorString, parseMajorToMinor } from "./money";

describe("money", () => {
  it("formats birr", () => {
    expect(formatPrice(395_000)).toBe("ETB 3,950");
    expect(formatPrice(395_050)).toBe("ETB 3,950.50");
  });

  it("parses typed amounts into exact minor units", () => {
    expect(parseMajorToMinor("3950")).toBe(395_000);
    expect(parseMajorToMinor("3,950.5")).toBe(395_050);
    expect(parseMajorToMinor("0.07")).toBe(7);
    expect(parseMajorToMinor("19.99")).toBe(1_999);
  });

  it("rejects anything else", () => {
    for (const bad of ["", "-1", "1.234", "abc", "1e5", "1..2"]) {
      expect(parseMajorToMinor(bad)).toBeNull();
    }
  });

  it("round-trips back to an editable string", () => {
    expect(minorToMajorString(395_000)).toBe("3950");
    expect(minorToMajorString(1_205)).toBe("12.05");
  });
});
