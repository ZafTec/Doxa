import { ORDER_STATUS_LABELS, type OrderStatus } from "@/lib/content/commerce";
import type { CustomerTimelineEventDto } from "@/lib/server/order/dto";
import { formatOrderTime } from "@/lib/util/order-number";

const STATUS_COPY: Record<OrderStatus, string> = {
  PENDING: "We received your order and will call to confirm delivery.",
  CONFIRMED: "Your order is confirmed and being prepared.",
  OUT_FOR_DELIVERY: "Your order is on its way to you.",
  DELIVERED: "Your order was delivered.",
  CANCELLED: "This order was cancelled.",
};

function describe(e: CustomerTimelineEventDto): { title: string; body: string | null } {
  if ((e.type === "created" || e.type === "status") && e.status) {
    return { title: e.type === "created" ? "Order placed" : ORDER_STATUS_LABELS[e.status], body: STATUS_COPY[e.status] };
  }
  if (e.type === "message") return { title: "Message from Doxa", body: e.message };
  if (e.type === "payment") return { title: e.message.replace(/^Payment: /, "Payment "), body: null };
  return { title: e.message, body: null };
}

type Entry = { event: CustomerTimelineEventDto; title: string; body: string | null; note: string | null };

/**
 * A message staff wrote with a status change ("Reason, for the customer")
 * reads as part of that change, not as a separate entry.
 */
function toEntries(events: CustomerTimelineEventDto[]): Entry[] {
  const entries: Entry[] = [];
  for (const e of events) {
    const prev = entries.at(-1);
    if (
      e.type === "message" &&
      prev?.event.type === "status" &&
      !prev.note &&
      new Date(e.createdAt).getTime() - new Date(prev.event.createdAt).getTime() < 5000
    ) {
      prev.note = e.message;
      continue;
    }
    entries.push({ event: e, ...describe(e), note: null });
  }
  return entries;
}

/** The customer's order history, newest first. */
export function OrderTimeline({ events }: { events: CustomerTimelineEventDto[] }) {
  const ordered = toEntries(events).reverse();
  return (
    <ol className="relative space-y-6 border-l border-border pl-6">
      {ordered.map(({ event: e, title, body, note }, i) => {
        return (
          <li key={e.id} className="relative">
            <span
              aria-hidden
              className={
                "absolute top-1.5 -left-[29px] size-2.5 rounded-full border " +
                (i === 0 ? "border-accent bg-accent" : "border-border bg-background")
              }
            />
            <p className="text-sm font-medium">{title}</p>
            {body && <p className="mt-0.5 text-sm whitespace-pre-line text-muted-foreground">{body}</p>}
            {note && <p className="mt-2 border-l-2 border-border pl-3 text-sm whitespace-pre-line">{note}</p>}
            <p className="mt-1 text-xs text-muted-foreground tabular-nums">
              <time dateTime={e.createdAt}>{formatOrderTime(e.createdAt)}</time>
            </p>
          </li>
        );
      })}
    </ol>
  );
}

/** When each progress step was reached, from the timeline. */
export function stepTimes(events: CustomerTimelineEventDto[]): Partial<Record<OrderStatus, string>> {
  const out: Partial<Record<OrderStatus, string>> = {};
  for (const e of events) if (e.status && !out[e.status]) out[e.status] = e.createdAt;
  return out;
}
