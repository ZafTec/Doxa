import { describe, expect, test } from "bun:test";
import { csvCell, toCsv } from "./csv";

describe("csv", () => {
  test("quotes commas, quotes and newlines", () => {
    expect(csvCell("a,b")).toBe('"a,b"');
    expect(csvCell('say "hi"')).toBe('"say ""hi"""');
    expect(csvCell("two\nlines")).toBe('"two\nlines"');
  });
  test("neutralises spreadsheet formulas", () => {
    expect(csvCell("=HYPERLINK(1)")).toBe("'=HYPERLINK(1)");
    expect(csvCell("+1")).toBe("'+1");
    expect(csvCell("@x")).toBe("'@x");
  });
  test("empty for null and undefined", () => {
    expect(csvCell(null)).toBe("");
    expect(csvCell(undefined)).toBe("");
  });
  test("builds rows with CRLF", () => {
    expect(toCsv(["email"], [["a@x.com"], ["b@x.com"]])).toBe("email\r\na@x.com\r\nb@x.com\r\n");
  });
});
