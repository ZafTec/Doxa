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
import { Select, Textarea } from "@/app/components/ui/input";
import { Eyebrow } from "@/app/components/ui/eyebrow";
import { FormError } from "@/app/admin/components/form-error";

export function OrderActions({
  orderId,
  status,
  paymentStatus,
  nextStatuses,
}: {
  orderId: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  nextStatuses: OrderStatus[];
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState("");

  async function update(payload: { status?: OrderStatus; paymentStatus?: PaymentStatus; note?: string }) {
    setPending(true);
    setError(null);
    try {
      await storeClientApi.updateOrder(orderId, payload);
      setNote("");
      router.refresh();
    } catch (err) {
      setError(ApiError.fromUnknown(err).message);
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-6">
      <FormError message={error} />

      <div className="space-y-3">
        <Eyebrow as="h3">Move to</Eyebrow>
        {nextStatuses.length === 0 ? (
          <p className="text-sm text-muted-foreground">{ORDER_STATUS_LABELS[status]} is final.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {nextStatuses.map((s) => (
              <Button
                key={s}
                size="sm"
                variant={s === "CANCELLED" ? "secondary" : "primary"}
                disabled={pending}
                onClick={() => update({ status: s })}
              >
                {s === "CANCELLED" ? "Cancel order (restocks)" : ORDER_STATUS_LABELS[s]}
              </Button>
            ))}
          </div>
        )}
      </div>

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
        onSubmit={(e) => {
          e.preventDefault();
          if (note.trim()) void update({ note: note.trim() });
        }}
      >
        <Eyebrow as="h3">Add a note</Eyebrow>
        <Textarea
          rows={3}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Called the customer, delivery set for Thursday afternoon."
        />
        <Button size="sm" variant="secondary" type="submit" disabled={pending || !note.trim()}>
          Save note
        </Button>
      </form>
    </div>
  );
}
