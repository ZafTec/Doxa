/**
 * Date ranges and time buckets for the admin dashboard. The store runs on
 * Addis Ababa time (UTC+3 all year, no daylight saving), so buckets start
 * at local midnight. Pure functions, no database.
 */

export const DASHBOARD_RANGES = ["7d", "30d", "90d", "12m"] as const;
export type DashboardRange = (typeof DASHBOARD_RANGES)[number];

export const RANGE_LABELS: Record<DashboardRange, string> = {
  "7d": "7 days",
  "30d": "30 days",
  "90d": "90 days",
  "12m": "12 months",
};

export type BucketUnit = "day" | "week" | "month";

const STORE_OFFSET_MS = 3 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export function parseRange(value: string | undefined): DashboardRange {
  return (DASHBOARD_RANGES as readonly string[]).includes(value ?? "") ? (value as DashboardRange) : "30d";
}

/** Local (store time) calendar fields of a UTC instant. */
function local(d: Date) {
  const l = new Date(d.getTime() + STORE_OFFSET_MS);
  return { y: l.getUTCFullYear(), m: l.getUTCMonth(), d: l.getUTCDate(), dow: l.getUTCDay() };
}

/** UTC instant of local midnight on the given local date. */
function localMidnight(y: number, m: number, d: number): Date {
  return new Date(Date.UTC(y, m, d) - STORE_OFFSET_MS);
}

/** Start of the bucket that contains `d`. Weeks start on Monday. */
export function bucketStart(d: Date, unit: BucketUnit): Date {
  const { y, m, d: day, dow } = local(d);
  if (unit === "month") return localMidnight(y, m, 1);
  if (unit === "week") return localMidnight(y, m, day - ((dow + 6) % 7));
  return localMidnight(y, m, day);
}

function addBuckets(d: Date, unit: BucketUnit, n: number): Date {
  const { y, m, d: day } = local(d);
  if (unit === "month") return localMidnight(y, m + n, 1);
  return localMidnight(y, m, day + n * (unit === "week" ? 7 : 1));
}

export type RangeWindow = {
  range: DashboardRange;
  unit: BucketUnit;
  /** Inclusive start of the current period. */
  start: Date;
  /** Exclusive end (now). */
  end: Date;
  /** The same-length period just before, for comparisons. */
  previousStart: Date;
  /** Start of every bucket in the period, oldest first. */
  buckets: Date[];
};

export function rangeWindow(range: DashboardRange, now = new Date()): RangeWindow {
  const unit: BucketUnit = range === "12m" ? "month" : range === "90d" ? "week" : "day";
  const today = bucketStart(now, "day");
  let start: Date;
  if (range === "12m") start = addBuckets(bucketStart(now, "month"), "month", -11);
  else start = new Date(today.getTime() - ((range === "7d" ? 7 : range === "30d" ? 30 : 90) - 1) * DAY_MS);

  const length = now.getTime() - start.getTime();
  const previousStart = range === "12m" ? addBuckets(start, "month", -12) : new Date(start.getTime() - length);

  const buckets: Date[] = [];
  for (let b = bucketStart(start, unit); b < now; b = addBuckets(b, unit, 1)) buckets.push(b);
  return { range, unit, start, end: now, previousStart, buckets };
}

/** Sums values into the window's buckets. Points outside the window are ignored. */
export function bucketize<T>(
  window: RangeWindow,
  rows: T[],
  at: (row: T) => Date,
  value: (row: T) => number,
): number[] {
  const index = new Map(window.buckets.map((b, i) => [b.getTime(), i]));
  const out = window.buckets.map(() => 0);
  for (const row of rows) {
    const t = at(row);
    if (t < window.start || t >= window.end) continue;
    const i = index.get(bucketStart(t, window.unit).getTime());
    if (i !== undefined) out[i] += value(row);
  }
  return out;
}

/** Percent change, or null when there's nothing to compare with. */
export function percentChange(current: number, previous: number): number | null {
  if (previous === 0) return null;
  return Math.round(((current - previous) / previous) * 100);
}

/** Short and long labels for a bucket, in store time. */
export function bucketLabels(start: Date, unit: BucketUnit): { short: string; long: string } {
  const tz = "Africa/Addis_Ababa";
  if (unit === "month") {
    return {
      short: start.toLocaleDateString("en-GB", { month: "short", timeZone: tz }),
      long: start.toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: tz }),
    };
  }
  const short = start.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: tz });
  return { short, long: unit === "week" ? `Week of ${short}` : start.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: tz }) };
}
