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
import { OrderActions } from "./order-actions";

const when = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Addis_Ababa" });

export default async function AdminOrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const order = await storeAdminApi.order(id).catch(() => null);
  if (!order) notFound();

  return (
    <div className="space-y-10">
      <div>
        <Link
          href="/admin/orders"
          className={eyebrowBaseClassName + " mb-3 inline-block text-muted-foreground hover:text-foreground"}
        >
          ← Orders
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight">{order.number}</h1>
        <p className="text-sm text-muted-foreground">
          Placed {when(order.createdAt)} · {ORDER_STATUS_LABELS[order.status]} ·{" "}
          {PAYMENT_METHOD_LABELS[order.paymentMethod]}, {PAYMENT_STATUS_LABELS[order.paymentStatus].toLowerCase()}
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
                            <Link href={`/admin/items/${l.itemId}`} className="underline underline-offset-4">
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
                    {e.message}
                    {e.actor && <span className="text-muted-foreground"> · {e.actor}</span>}
                  </span>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <div className="space-y-6">
          <Card className="space-y-1 text-sm">
            <Eyebrow as="h2" className="mb-2 block">
              Deliver to
            </Eyebrow>
            <p className="font-medium">{order.customerName}</p>
            <p>
              <a href={`tel:${order.phone}`} className="underline underline-offset-4">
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
            />
          </Card>
        </div>
      </div>
    </div>
  );
}
