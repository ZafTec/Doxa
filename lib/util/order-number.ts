/**
 * Order numbers look like DX-7K3F9Q. Shoppers type them from an SMS, a call or
 * a screenshot, so lookups accept any case, spaces, dashes and a missing "DX".
 */

export const ORDER_NUMBER_PATTERN = /^DX-[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{6}$/;

/** "dx hgv7f5", "HGV7F5", "DX–HGV7F5" -> "DX-HGV7F5". Returns null when it can't be one. */
export function normalizeOrderNumber(input: string): string | null {
  const compact = input.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const body = compact.length === 8 && compact.startsWith("DX") ? compact.slice(2) : compact;
  if (body.length !== 6) return null;
  const number = `DX-${body}`;
  return ORDER_NUMBER_PATTERN.test(number) ? number : null;
}

const ADDIS = "Africa/Addis_Ababa";
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "16 Dec 2026, 13:57" in Addis Ababa time, the store's clock. */
export function formatOrderTime(iso: string): string {
  return new Date(iso).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: ADDIS });
}

/**
 * Delivery windows are calendar days (stored as dates at UTC midnight).
 * "Thu 18 Dec" or "Thu 18 – Fri 19 Dec".
 */
export function formatDeliveryWindow(start: string | null, end: string | null): string | null {
  if (!start) return null;
  // Built from parts, not toLocaleDateString: ICU versions differ on commas
  // ("Fri, 18 Dec" vs "Fri 18 Dec") and this text goes into SMS.
  const fmt = (iso: string, withMonth: boolean) => {
    const d = new Date(iso);
    const day = `${WEEKDAYS[d.getUTCDay()]} ${d.getUTCDate()}`;
    return withMonth ? `${day} ${MONTHS[d.getUTCMonth()]}` : day;
  };
  if (!end || end === start) return fmt(start, true);
  const sameMonth = start.slice(0, 7) === end.slice(0, 7);
  return `${fmt(start, !sameMonth)} – ${fmt(end, true)}`;
}
