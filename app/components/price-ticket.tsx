import { formatPrice } from "@/lib/util/money";
import { RollingPrice } from "./ui/rolling-price";

/**
 * The whole price, itemised: watch, delivery, total. Amounts are minor units,
 * and the delivery fee comes from the same rule checkout charges with.
 */
export function PriceTicket({
  watchLabel,
  watchAmount,
  deliveryArea,
  deliveryFee,
  note,
}: {
  watchLabel: string;
  watchAmount: number;
  deliveryArea: string;
  deliveryFee: number;
  note?: string;
}) {
  return (
    <div className="border-t border-foreground">
      <dl className="text-sm">
        <div className="flex items-baseline justify-between gap-4 border-b border-border py-3">
          <dt className="text-muted-foreground">{watchLabel}</dt>
          <dd className="whitespace-nowrap tabular-nums">{formatPrice(watchAmount)}</dd>
        </div>
        <div className="flex items-baseline justify-between gap-4 border-b border-border py-3">
          <dt className="text-muted-foreground">Delivery in {deliveryArea}</dt>
          <dd className="whitespace-nowrap tabular-nums">{deliveryFee === 0 ? "Free" : formatPrice(deliveryFee)}</dd>
        </div>
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 py-3">
          <dt className="font-medium">You pay</dt>
          <dd>
            <RollingPrice
              value={watchAmount + deliveryFee}
              className="text-[clamp(1.875rem,1.2rem+2.4vw,2.75rem)] font-semibold tracking-[-0.02em]"
            />
          </dd>
        </div>
      </dl>
      {note ? <p className="border-t border-border pt-3 text-xs text-muted-foreground">{note}</p> : null}
    </div>
  );
}
