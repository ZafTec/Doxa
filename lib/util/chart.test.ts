import { describe, expect, test } from "bun:test";
import { niceMax } from "./chart";

describe("niceMax", () => {
  test("rounds up to 1, 2, 5 steps", () => {
    expect(niceMax(0)).toBe(1);
    expect(niceMax(3)).toBe(5);
    expect(niceMax(7)).toBe(10);
    expect(niceMax(12)).toBe(20);
    expect(niceMax(1_250_000)).toBe(2_000_000);
    expect(niceMax(100)).toBe(100);
  });
});
