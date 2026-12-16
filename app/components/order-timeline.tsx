import { Check } from "lucide-react";
import { ORDER_STATUSES, ORDER_STATUS_LABELS, type OrderStatus } from "@/lib/content/commerce";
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
    <ol className="relative space-y-8 border-l-2 border-border pl-8">
      {ordered.map(({ event: e, title, body, note }, i) => {
        const latest = i === 0;
        return (
          <li key={e.id} className="relative">
            <span
              aria-hidden
              className={
                "absolute top-0.5 -left-[42px] flex size-5 items-center justify-center rounded-full border-2 " +
                (latest ? "border-accent bg-accent" : "border-border bg-background")
              }
            >
              {latest && <span className="size-1.5 rounded-full bg-accent-foreground" />}
            </span>
            <p className={latest ? "text-base font-semibold" : "text-sm font-medium"}>{title}</p>
            {body && <p className="mt-1 text-sm whitespace-pre-line text-muted-foreground">{body}</p>}
            {note && <p className="mt-2 border-l-2 border-accent pl-3 text-sm whitespace-pre-line">{note}</p>}
            <p className="mt-1.5 text-xs text-muted-foreground tabular-nums">
              <time dateTime={e.createdAt}>{formatOrderTime(e.createdAt)}</time>
            </p>
          </li>
        );
      })}
    </ol>
  );
}

const PROGRESS = ORDER_STATUSES.filter((s) => s !== "CANCELLED");

/**
 * The status tracker at the top of an order: big numbered markers, a thick
 * rail that fills as the order moves, and the current step called out.
 * Stacks vertically on phones, runs across on wider screens.
 */
export function OrderProgress({
  status,
  reached,
  className = "",
}: {
  status: OrderStatus;
  reached: Partial<Record<OrderStatus, string>>;
  className?: string;
}) {
  const current = PROGRESS.indexOf(status as (typeof PROGRESS)[number]);
  return (
    <ol
      aria-label="Order progress"
      className={"grid gap-0 border border-border px-6 py-6 sm:grid-cols-4 sm:px-4 sm:py-8 " + className}
    >
      {PROGRESS.map((s, i) => {
        const done = i < current || (i === current && s === "DELIVERED");
        const isCurrent = i === current;
        const reachedAt = i <= current ? reached[s] : undefined;
        const last = i === PROGRESS.length - 1;
        return (
          <li
            key={s}
            aria-current={isCurrent ? "step" : undefined}
            className="relative flex gap-4 pb-8 last:pb-0 sm:flex-col sm:items-center sm:gap-3 sm:pb-0 sm:text-center"
          >
            {!last && (
              <span
                aria-hidden
                className={
                  "absolute top-10 bottom-0 left-[18px] w-1 sm:top-[18px] sm:bottom-auto sm:left-[calc(50%+24px)] sm:h-1 sm:w-[calc(100%-48px)] " +
                  (i < current ? "bg-accent" : "bg-border")
                }
              />
            )}
            <span aria-hidden className="relative flex size-10 shrink-0 items-center justify-center">
              {isCurrent && !done && (
                <span className="absolute inset-0 rounded-full bg-accent/25 motion-safe:animate-ping" />
              )}
              <span
                className={
                  "relative flex size-10 items-center justify-center rounded-full border-2 text-sm font-semibold tabular-nums " +
                  (i <= current
                    ? "border-accent bg-accent text-accent-foreground"
                    : "border-border bg-background text-muted-foreground")
                }
              >
                {done ? <Check className="size-5" strokeWidth={2.5} /> : i + 1}
              </span>
            </span>
            <span className="min-w-0 pt-1.5 sm:pt-0">
              <span
                className={
                  "block text-sm font-semibold uppercase tracking-[0.08em] " +
                  (i <= current ? "text-foreground" : "text-muted-foreground")
                }
              >
                {ORDER_STATUS_LABELS[s]}
              </span>
              {isCurrent && !done && (
                <span className="mt-1.5 inline-block bg-accent px-2 py-0.5 text-[11px] font-medium uppercase tracking-[0.08em] text-accent-foreground">
                  Now
                </span>
              )}
              {reachedAt && (
                <span className="mt-1.5 block text-xs text-muted-foreground tabular-nums">
                  {formatOrderTime(reachedAt)}
                </span>
              )}
            </span>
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
