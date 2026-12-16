import Link from "next/link";
import { notFound } from "next/navigation";
import { storeAdminApi } from "@/lib/api/endpoints/store-admin";
import { ORDER_TRANSITIONS } from "@/lib/server/order/service";
import {
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  formatEthiopianPhone,
} from "@/lib/content/commerce";
import { formatPrice } from "@/lib/util/money";
import { Card } from "@/app/components/ui/card";
import { Eyebrow, eyebrowBaseClassName } from "@/app/components/ui/eyebrow";
import { CopyButton } from "@/app/components/copy-button";
import { NotificationList } from "@/app/admin/components/notification-list";
import { formatDeliveryWindow, formatOrderTime as when } from "@/lib/util/order-number";
import { notificationDeliveryLive } from "@/lib/server/notify";
import { OrderActions } from "./order-actions";
import { textLinkClassName } from "@/app/components/ui/text-link";

export default async function AdminOrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const order = await storeAdminApi.order(id).catch(() => null);
  if (!order) notFound();
  const live = notificationDeliveryLive();
  const deliveryWindow = formatDeliveryWindow(order.deliveryWindowStart, order.deliveryWindowEnd);

  return (
    <div className="space-y-10">
      <div>
        <Link
          href="/admin/orders"
          className={eyebrowBaseClassName + " mb-3 inline-block text-muted-foreground hover:text-foreground"}
        >
          ← Orders
        </Link>
        <div className="mb-2 flex flex-wrap items-center gap-4">
          <h1 className="font-mono text-3xl font-semibold tracking-[0.08em] select-all">{order.number}</h1>
          <CopyButton value={order.number} label="Copy" size="xs" ariaLabel={`Copy order number ${order.number}`} />
        </div>
        <p className="text-sm text-muted-foreground">
          Placed {when(order.createdAt)} · {ORDER_STATUS_LABELS[order.status]} ·{" "}
          {PAYMENT_METHOD_LABELS[order.paymentMethod]}, {PAYMENT_STATUS_LABELS[order.paymentStatus].toLowerCase()}
          {deliveryWindow && ` · expected ${deliveryWindow}`}
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
        <div className="space-y-8">
          <section>
            <Eyebrow as="h2" className="mb-3 block">
              Items
            </Eyebrow>
            <table className="w-full border-collapse text-sm">
              <tbody>
                {order.lines.map((l) => (
                  <tr key={l.id} className="border-b border-border">
                    <td className="py-3 pr-4">
                      <span className="block font-medium">{l.name}</span>
                      <span className="text-xs text-muted-foreground">
                        {l.brand} · {l.color}
                        {l.itemId && l.variantId ? (
                          <>
                            {" · "}
                            <Link href={`/admin/items/${l.itemId}`} className={textLinkClassName}>
                              catalog
                            </Link>
                          </>
                        ) : (
                          " · removed from catalog"
                        )}
                      </span>
                    </td>
                    <td className="py-3 pr-4 text-right tabular-nums text-muted-foreground">
                      {l.quantity} × {formatPrice(l.unitPrice)}
                    </td>
                    <td className="py-3 text-right tabular-nums">{formatPrice(l.lineTotal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <dl className="mt-4 space-y-1 text-sm tabular-nums">
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Subtotal</dt>
                <dd>{formatPrice(order.subtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Delivery</dt>
                <dd>{order.deliveryFee === 0 ? "Free" : formatPrice(order.deliveryFee)}</dd>
              </div>
              <div className="flex justify-between font-medium">
                <dt>Total</dt>
                <dd>{formatPrice(order.total)}</dd>
              </div>
            </dl>
          </section>

          <section>
            <Eyebrow as="h2" className="mb-3 block">
              History
            </Eyebrow>
            <ol className="space-y-2 text-sm">
              {order.events.map((e) => (
                <li key={e.id} className="flex gap-4">
                  <span className="w-40 shrink-0 text-muted-foreground tabular-nums">{when(e.createdAt)}</span>
                  <span>
                    {e.type === "message" ? `To customer: ${e.message}` : e.message}
                    {e.actor && <span className="text-muted-foreground"> · {e.actor}</span>}
                    {e.customerVisible && (
                      <span className="ml-2 text-[11px] uppercase tracking-[0.08em] text-muted-foreground">
                        Customer sees
                      </span>
                    )}
                  </span>
                </li>
              ))}
            </ol>
          </section>

          <section>
            <Eyebrow as="h2" className="mb-1 block">
              Notifications
            </Eyebrow>
            <p className="mb-3 text-xs text-muted-foreground">
              {live.sms && live.email
                ? "SMS and email go out through the connected providers."
                : live.sms || live.email
                  ? `${live.sms ? "SMS" : "Email"} goes out; ${live.sms ? "email" : "SMS"} is logged here, not sent.`
                  : "No SMS or email provider is connected yet, so messages are logged here instead of being sent."}
            </p>
            {order.notifications.length === 0 ? (
              <p className="text-sm text-muted-foreground">None yet.</p>
            ) : (
              <NotificationList items={order.notifications} />
            )}
          </section>
        </div>

        <div className="space-y-6">
          <Card className="space-y-1 text-sm">
            <Eyebrow as="h2" className="mb-2 block">
              Deliver to
            </Eyebrow>
            <p className="font-medium">{order.customerName}</p>
            <p>
              <a href={`tel:${order.phone}`} className={textLinkClassName}>
                {formatEthiopianPhone(order.phone)}
              </a>
            </p>
            {order.email && <p className="text-muted-foreground">{order.email}</p>}
            <p className="pt-2">
              {order.addressLine}
              <br />
              {order.subcity}, {order.city}
            </p>
            {order.notes && <p className="pt-2 text-muted-foreground">Note: {order.notes}</p>}
          </Card>

          <Card>
            <OrderActions
              orderId={order.id}
              status={order.status}
              paymentStatus={order.paymentStatus}
              nextStatuses={ORDER_TRANSITIONS[order.status]}
              deliveryWindowStart={order.deliveryWindowStart}
              deliveryWindowEnd={order.deliveryWindowEnd}
              hasEmail={Boolean(order.email)}
            />
          </Card>
        </div>
      </div>
    </div>
  );
}
