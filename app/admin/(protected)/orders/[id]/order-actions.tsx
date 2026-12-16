"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { storeClientApi } from "@/lib/api/endpoints/store-client";
import { ApiError } from "@/lib/api/errors";
import {
  ORDER_STATUS_LABELS,
  PAYMENT_STATUSES,
  PAYMENT_STATUS_LABELS,
  type OrderStatus,
  type PaymentStatus,
} from "@/lib/content/commerce";
import { Button } from "@/app/components/ui/button";
import { Input, Select, Textarea } from "@/app/components/ui/input";
import { Eyebrow, eyebrowClassName } from "@/app/components/ui/eyebrow";
import { FormError } from "@/app/admin/components/form-error";

type Payload = Parameters<typeof storeClientApi.updateOrder>[1];

const MOVE_LABEL: Record<OrderStatus, string> = {
  PENDING: "Mark as received",
  CONFIRMED: "Mark as confirmed",
  OUT_FOR_DELIVERY: "Mark out for delivery",
  DELIVERED: "Mark as delivered",
  CANCELLED: "Cancel order and restock",
};

/** "2026-12-18T00:00:00.000Z" -> "2026-12-18" for a date input. */
const day = (iso: string | null) => (iso ? iso.slice(0, 10) : "");

export function OrderActions({
  orderId,
  status,
  paymentStatus,
  nextStatuses,
  deliveryWindowStart,
  deliveryWindowEnd,
  hasEmail,
}: {
  orderId: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  nextStatuses: OrderStatus[];
  deliveryWindowStart: string | null;
  deliveryWindowEnd: string | null;
  hasEmail: boolean;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [moving, setMoving] = useState<OrderStatus | null>(null);
  const [moveMessage, setMoveMessage] = useState("");
  const [note, setNote] = useState("");
  const [noteForCustomer, setNoteForCustomer] = useState(false);
  const [windowStart, setWindowStart] = useState(day(deliveryWindowStart));
  const [windowEnd, setWindowEnd] = useState(day(deliveryWindowEnd));

  async function update(payload: Payload): Promise<boolean> {
    setPending(true);
    setError(null);
    try {
      await storeClientApi.updateOrder(orderId, payload);
      router.refresh();
      return true;
    } catch (err) {
      setError(ApiError.fromUnknown(err).message);
      return false;
    } finally {
      setPending(false);
    }
  }

  const channels = hasEmail ? "SMS and email" : "SMS";

  return (
    <div className="space-y-8">
      <FormError message={error} />

      <div className="space-y-3">
        <Eyebrow as="h3">Move to</Eyebrow>
        {nextStatuses.length === 0 ? (
          <p className="text-sm text-muted-foreground">{ORDER_STATUS_LABELS[status]} is final.</p>
        ) : moving ? (
          <form
            className="space-y-3 border border-border p-4"
            onSubmit={async (e) => {
              e.preventDefault();
              const ok = await update({ status: moving, customerMessage: moveMessage.trim() || undefined });
              if (ok) {
                setMoving(null);
                setMoveMessage("");
              }
            }}
          >
            <p className="text-sm font-medium">{MOVE_LABEL[moving]}</p>
            <label className="block space-y-2">
              <span className={"block " + eyebrowClassName}>
                {moving === "CANCELLED" ? "Reason, for the customer (optional)" : "Message to the customer (optional)"}
              </span>
              <Textarea
                rows={3}
                maxLength={500}
                value={moveMessage}
                onChange={(e) => setMoveMessage(e.target.value)}
                placeholder={
                  moving === "CANCELLED"
                    ? "The strap you picked is out of stock. We'll call you about a replacement."
                    : moving === "OUT_FOR_DELIVERY"
                      ? "Our courier will call you before arriving."
                      : ""
                }
              />
            </label>
            <p className="text-xs text-muted-foreground">
              Shows on their order page and goes into the {channels} update (see Notifications).
            </p>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" type="submit" disabled={pending} variant="primary">
                {pending ? "Saving…" : MOVE_LABEL[moving]}
              </Button>
              <Button size="sm" type="button" variant="ghost" disabled={pending} onClick={() => setMoving(null)}>
                Back
              </Button>
            </div>
          </form>
        ) : (
          <div className="flex flex-wrap gap-2">
            {nextStatuses.map((s) => (
              <Button
                key={s}
                size="sm"
                variant={s === "CANCELLED" ? "secondary" : "primary"}
                disabled={pending}
                onClick={() => setMoving(s)}
              >
                {s === "CANCELLED" ? "Cancel order" : ORDER_STATUS_LABELS[s]}
              </Button>
            ))}
          </div>
        )}
      </div>

      {status !== "CANCELLED" && status !== "DELIVERED" && (
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (windowStart) void update({ deliveryWindow: { start: windowStart, end: windowEnd || undefined } });
          }}
        >
          <Eyebrow as="h3">Expected delivery</Eyebrow>
          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1">
              <span className={"block " + eyebrowClassName}>From</span>
              <Input compact type="date" value={windowStart} onChange={(e) => setWindowStart(e.target.value)} />
            </label>
            <label className="space-y-1">
              <span className={"block " + eyebrowClassName}>To (optional)</span>
              <Input
                compact
                type="date"
                value={windowEnd}
                min={windowStart || undefined}
                onChange={(e) => setWindowEnd(e.target.value)}
              />
            </label>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="secondary" type="submit" disabled={pending || !windowStart}>
              Save window
            </Button>
            {deliveryWindowStart && (
              <Button
                size="sm"
                variant="ghost"
                type="button"
                disabled={pending}
                onClick={async () => {
                  if (await update({ deliveryWindow: null })) {
                    setWindowStart("");
                    setWindowEnd("");
                  }
                }}
              >
                Clear
              </Button>
            )}
          </div>
          <p className="text-xs text-muted-foreground">Shown to the customer on their order page.</p>
        </form>
      )}

      <div className="space-y-3">
        <Eyebrow as="h3">Payment</Eyebrow>
        <Select
          value={paymentStatus}
          disabled={pending}
          onChange={(e) => update({ paymentStatus: e.target.value as PaymentStatus })}
          className="max-w-xs"
        >
          {PAYMENT_STATUSES.map((p) => (
            <option key={p} value={p}>
              {PAYMENT_STATUS_LABELS[p]}
            </option>
          ))}
        </Select>
      </div>

      <form
        className="space-y-3"
        onSubmit={async (e) => {
          e.preventDefault();
          const text = note.trim();
          if (!text) return;
          const ok = await update(noteForCustomer ? { customerMessage: text } : { note: text });
          if (ok) {
            setNote("");
            setNoteForCustomer(false);
          }
        }}
      >
        <Eyebrow as="h3">Add a note</Eyebrow>
        <Textarea
          rows={3}
          maxLength={noteForCustomer ? 500 : 1000}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Called the customer, delivery set for Thursday afternoon."
        />
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={noteForCustomer} onChange={(e) => setNoteForCustomer(e.target.checked)} />
          Show on the customer&apos;s order page
        </label>
        <Button size="sm" variant="secondary" type="submit" disabled={pending || !note.trim()}>
          {noteForCustomer ? "Post for customer" : "Save note"}
        </Button>
      </form>
    </div>
  );
}
