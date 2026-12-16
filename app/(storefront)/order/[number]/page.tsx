import type { Metadata } from "next";
import { noindex } from "@/lib/seo/metadata";
import Link from "next/link";
import { cachedStoreSettings } from "@/lib/server/catalog";
import { db } from "@/lib/server/db";
import { findOrderByToken } from "@/lib/server/order/service";
import {
  ORDER_STATUSES,
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  formatEthiopianPhone,
} from "@/lib/content/commerce";
import { formatPrice } from "@/lib/util/money";
import { Eyebrow } from "@/app/components/ui/eyebrow";
import { buttonVariants } from "@/app/components/ui/button";
import { ProductImage } from "@/app/components/product-image";
import { OrderNumberHero } from "@/app/components/order-number";
import { OrderTimeline, stepTimes } from "@/app/components/order-timeline";
import { formatDeliveryWindow, formatOrderTime } from "@/lib/util/order-number";

export const metadata: Metadata = { title: "Your order", robots: noindex };
export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ number: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

const PROGRESS = ORDER_STATUSES.filter((s) => s !== "CANCELLED");

export default async function OrderPage({ params, searchParams }: Props) {
  const { number } = await params;
  const sp = await searchParams;
  const token = typeof sp.t === "string" ? sp.t : "";
  const order = token ? await findOrderByToken(db(), number.toUpperCase(), token) : null;

  if (!order) {
    return (
      <div className="mx-auto max-w-[560px] px-6 py-20 text-center">
        <h1 className="mb-3 text-2xl font-semibold tracking-tight">We couldn&apos;t open that order.</h1>
        <p className="mb-8 text-sm text-muted-foreground">
          The link may be incomplete. Look it up with your order number and phone instead.
        </p>
        <Link href={`/track-order?number=${encodeURIComponent(number)}`} className={buttonVariants({ size: "sm" })}>
          Track an order
        </Link>
      </div>
    );
  }

  const settings = await cachedStoreSettings();
  const step = PROGRESS.indexOf(order.status as (typeof PROGRESS)[number]);
  const awaitingTransfer =
    order.paymentMethod === "BANK_TRANSFER" && order.paymentStatus === "UNPAID" && order.status !== "CANCELLED";

  const reached = stepTimes(order.timeline);
  const deliveryWindow = formatDeliveryWindow(order.deliveryWindowStart, order.deliveryWindowEnd);
  const open = order.status !== "CANCELLED" && order.status !== "DELIVERED";

  return (
    <div className="mx-auto w-full max-w-[880px] px-6 py-16 md:px-12">
      <Eyebrow as="p" className="mb-2">
        Placed {formatOrderTime(order.createdAt)}
      </Eyebrow>
      <h1 className="mb-2 text-3xl font-semibold tracking-tight">
        {order.status === "CANCELLED"
          ? "This order was cancelled."
          : order.status === "DELIVERED"
            ? "Delivered. Enjoy your watch."
            : `Thank you, ${order.customerName.split(" ")[0]}.`}
      </h1>
      <p className="mb-8 text-sm text-muted-foreground">
        {order.status === "PENDING"
          ? `We received your order and will call ${formatEthiopianPhone(order.phone)} to confirm delivery.`
          : `Status: ${ORDER_STATUS_LABELS[order.status]}.`}
      </p>

      <OrderNumberHero
        number={order.number}
        copyLink
        className="mb-12"
        note={
          <>
            Keep this number. With the phone you ordered with, it&apos;s how you find this order again on{" "}
            <Link href={`/track-order?number=${order.number}`} className="text-foreground underline underline-offset-4">
              Track an order
            </Link>
            , and it&apos;s what to give us if you call.
          </>
        }
      />

      {order.status !== "CANCELLED" && (
        <ol className={(open ? "mb-6" : "mb-12") + " grid grid-cols-4 gap-2 text-center"}>
          {PROGRESS.map((s, i) => (
            <li
              key={s}
              className={
                "border-t-2 pt-2 text-[11px] uppercase tracking-[0.08em] " +
                (i <= step ? "border-accent text-foreground" : "border-border text-muted-foreground")
              }
            >
              {ORDER_STATUS_LABELS[s]}
              {i <= step && reached[s] && (
                <span className="mt-1 block text-[11px] normal-case tracking-normal text-muted-foreground tabular-nums">
                  {formatOrderTime(reached[s]!)}
                </span>
              )}
            </li>
          ))}
        </ol>
      )}

      {open && (
        <p className="mb-12 text-sm">
          <span className="text-muted-foreground">Expected delivery: </span>
          {deliveryWindow ?? settings.deliveryEstimate ?? "we'll agree a time when we call you"}
        </p>
      )}

      {awaitingTransfer && settings.bankTransferInstructions && (
        <section className="mb-12 border border-accent p-6">
          <Eyebrow as="h2" className="mb-3 block">
            Complete your bank transfer
          </Eyebrow>
          <p className="mb-3 text-sm">
            Send <span className="font-medium tabular-nums">{formatPrice(order.total)}</span> and use{" "}
            <span className="font-medium">{order.number}</span> as the reference.
          </p>
          <p className="whitespace-pre-line text-sm text-muted-foreground">{settings.bankTransferInstructions}</p>
        </section>
      )}

      <div className="grid gap-10 md:grid-cols-[1fr_260px]">
        <section>
          <Eyebrow as="h2" className="mb-3 block">
            Items
          </Eyebrow>
          <ul className="divide-y divide-border border-y border-border">
            {order.lines.map((l) => (
              <li key={l.id} className="flex gap-4 py-4">
                <ProductImage brand={l.brand} src={l.image ?? undefined} placeholderKey={l.id} className="size-16 shrink-0" />
                <div className="flex-1 text-sm">
                  <span className="block font-medium">{l.name}</span>
                  <span className="text-xs text-muted-foreground">
                    {l.brand} · {l.color} · {l.quantity} × {formatPrice(l.unitPrice)}
                  </span>
                </div>
                <span className="text-sm tabular-nums">{formatPrice(l.lineTotal)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-4 space-y-1 text-sm tabular-nums">
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Subtotal</dt>
              <dd>{formatPrice(order.subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Delivery</dt>
              <dd>{order.deliveryFee === 0 ? "Free" : formatPrice(order.deliveryFee)}</dd>
            </div>
            <div className="flex justify-between text-base font-medium">
              <dt>Total</dt>
              <dd>{formatPrice(order.total)}</dd>
            </div>
          </dl>
        </section>

        <aside className="space-y-6 text-sm">
          <div>
            <Eyebrow as="h2" className="mb-2 block">
              Delivering to
            </Eyebrow>
            <p>{order.customerName}</p>
            <p>{formatEthiopianPhone(order.phone)}</p>
            <p className="text-muted-foreground">
              {order.addressLine}
              <br />
              {order.subcity}, {order.city}
            </p>
          </div>
          <div>
            <Eyebrow as="h2" className="mb-2 block">
              Payment
            </Eyebrow>
            <p>
              {PAYMENT_METHOD_LABELS[order.paymentMethod]} · {PAYMENT_STATUS_LABELS[order.paymentStatus]}
            </p>
          </div>
          {(settings.contactPhone || settings.contactEmail) && (
            <div>
              <Eyebrow as="h2" className="mb-2 block">
                Questions
              </Eyebrow>
              {settings.contactPhone && <p>{settings.contactPhone}</p>}
              {settings.contactEmail && <p>{settings.contactEmail}</p>}
            </div>
          )}
        </aside>
      </div>

      {order.timeline.length > 0 && (
        <section className="mt-14">
          <Eyebrow as="h2" className="mb-5 block">
            Order history
          </Eyebrow>
          <OrderTimeline events={order.timeline} />
        </section>
      )}
    </div>
  );
}
