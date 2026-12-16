import { describe, expect, test } from "bun:test";
import { bucketStart, bucketize, parseRange, percentChange, rangeWindow } from "./range";

// 2026-12-16 10:00 UTC = 13:00 in Addis Ababa (a Wednesday).
const now = new Date("2026-12-16T10:00:00Z");

describe("dashboard ranges", () => {
  test("unknown range falls back to 30 days", () => {
    expect(parseRange(undefined)).toBe("30d");
    expect(parseRange("1y")).toBe("30d");
    expect(parseRange("7d")).toBe("7d");
  });

  test("days start at Addis midnight (21:00 UTC the day before)", () => {
    expect(bucketStart(new Date("2026-12-15T22:30:00Z"), "day").toISOString()).toBe("2026-12-15T21:00:00.000Z");
    expect(bucketStart(new Date("2026-12-15T20:30:00Z"), "day").toISOString()).toBe("2026-12-14T21:00:00.000Z");
  });

  test("weeks start on Monday, months on the 1st", () => {
    expect(bucketStart(now, "week").toISOString()).toBe("2026-12-13T21:00:00.000Z"); // Mon 14 Dec local
    expect(bucketStart(now, "month").toISOString()).toBe("2026-11-30T21:00:00.000Z"); // 1 Dec local
  });

  test("7 days has 7 daily buckets ending today", () => {
    const w = rangeWindow("7d", now);
    expect(w.unit).toBe("day");
    expect(w.buckets.length).toBe(7);
    expect(w.buckets[0].toISOString()).toBe("2026-12-09T21:00:00.000Z");
    expect(w.previousStart.getTime()).toBe(w.start.getTime() - (now.getTime() - w.start.getTime()));
  });

  test("12 months has 12 monthly buckets and a year-earlier comparison", () => {
    const w = rangeWindow("12m", now);
    expect(w.unit).toBe("month");
    expect(w.buckets.length).toBe(12);
    expect(w.start.toISOString()).toBe("2025-12-31T21:00:00.000Z"); // 1 Jan 2026 local
    expect(w.previousStart.toISOString()).toBe("2024-12-31T21:00:00.000Z");
  });

  test("90 days buckets by week", () => {
    const w = rangeWindow("90d", now);
    expect(w.unit).toBe("week");
    expect(w.buckets.length).toBeGreaterThanOrEqual(13);
    expect(w.buckets.length).toBeLessThanOrEqual(14);
  });

  test("bucketize sums into the right bucket and ignores outside rows", () => {
    const w = rangeWindow("7d", now);
    const rows = [
      { at: new Date("2026-12-16T08:00:00Z"), v: 5 }, // today
      { at: new Date("2026-12-15T22:00:00Z"), v: 2 }, // today (01:00 local)
      { at: new Date("2026-12-15T20:00:00Z"), v: 1 }, // yesterday (23:00 local)
      { at: new Date("2026-12-01T08:00:00Z"), v: 99 }, // before the window
    ];
    const out = bucketize(w, rows, (r) => r.at, (r) => r.v);
    expect(out[6]).toBe(7);
    expect(out[5]).toBe(1);
    expect(out.reduce((a, b) => a + b, 0)).toBe(8);
  });

  test("percent change", () => {
    expect(percentChange(150, 100)).toBe(50);
    expect(percentChange(50, 100)).toBe(-50);
    expect(percentChange(5, 0)).toBeNull();
  });
});
