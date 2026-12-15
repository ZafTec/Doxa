/**
 * Money helpers. All amounts are integers in minor units (santim for ETB).
 * Never accept floats - the database stores prices as `Int`.
 */

export const DEFAULT_CURRENCY = "ETB";

export function formatPrice(minorUnits: number, currency = DEFAULT_CURRENCY): string {
  const whole = minorUnits % 100 === 0;
  // Intl takes a number; dividing an integer by 100 is exact enough for display only.
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    currencyDisplay: "code",
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: 2,
  })
    .format(minorUnits / 100)
    .replace(/ /g, " ");
}

/** Same as formatPrice; kept for call sites that want the currency spelled out. */
export function formatPriceWithCurrencyLabel(
  minorUnits: number,
  currency = DEFAULT_CURRENCY,
): string {
  return formatPrice(minorUnits, currency);
}

/**
 * Parses a typed amount in major units ("3950", "3,950.5", "12.05") into
 * integer minor units without going through floating point. Returns null for
 * anything that isn't a plain non-negative amount with at most 2 decimals.
 */
export function parseMajorToMinor(input: string): number | null {
  const cleaned = input.trim().replace(/,/g, "");
  const match = /^(\d{1,9})(?:\.(\d{0,2}))?$/.exec(cleaned);
  if (!match) return null;
  const whole = Number(match[1]);
  const fraction = Number((match[2] ?? "").padEnd(2, "0"));
  return whole * 100 + fraction;
}

/** Integer minor units back to a plain editable string ("3950", "12.05"). */
export function minorToMajorString(minorUnits: number): string {
  const whole = Math.trunc(minorUnits / 100);
  const fraction = Math.abs(minorUnits % 100);
  return fraction === 0 ? String(whole) : `${whole}.${String(fraction).padStart(2, "0")}`;
}
