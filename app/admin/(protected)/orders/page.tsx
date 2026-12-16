import Link from "next/link";
import { storeAdminApi } from "@/lib/api/endpoints/store-admin";
import {
  ORDER_STATUSES,
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  formatEthiopianPhone,
  type OrderStatus,
} from "@/lib/content/commerce";
import { formatPrice } from "@/lib/util/money";
import { badgeVariants } from "@/app/components/ui/badge";
import { Eyebrow, eyebrowBaseClassName } from "@/app/components/ui/eyebrow";
import { Input } from "@/app/components/ui/input";
import { AdminEmptyState } from "@/app/admin/components/empty-state";
import { actionLinkClassName } from "@/app/components/ui/text-link";

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function AdminOrdersPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const statusParam = one(sp.status);
  const status = ORDER_STATUSES.includes(statusParam as OrderStatus) ? (statusParam as OrderStatus) : undefined;
  const q = one(sp.q)?.trim() || undefined;
  const page = Math.max(1, Number(one(sp.page)) || 1);

  const result = await storeAdminApi.orders({ status, q, page });
  const totalPages = Math.max(1, Math.ceil(result.totalCount / result.pageSize));

  const href = (next: { status?: string; page?: number }) => {
    const params = new URLSearchParams();
    const s = "status" in next ? next.status : status;
    if (s) params.set("status", s);
    if (q) params.set("q", q);
    if (next.page && next.page > 1) params.set("page", String(next.page));
    const qs = params.toString();
    return qs ? `/admin/orders?${qs}` : "/admin/orders";
  };

  return (
    <div>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">Orders</h1>
        <form action="/admin/orders" className="flex items-center gap-2">
          {status && <input type="hidden" name="status" value={status} />}
          <Input compact name="q" defaultValue={q} placeholder="Number, name or phone" className="w-56" />
          <button type="submit" className={eyebrowBaseClassName + " text-muted-foreground hover:text-foreground"}>
            Search
          </button>
        </form>
      </div>

      <div className="mb-6 flex flex-wrap gap-2">
        <Link href={href({ status: undefined })} className={badgeVariants({ variant: status ? "outline" : "solid" })}>
          All
        </Link>
        {ORDER_STATUSES.map((s) => (
          <Link
            key={s}
            href={href({ status: s })}
            className={badgeVariants({ variant: status === s ? "solid" : "outline" })}
          >
            {ORDER_STATUS_LABELS[s]}
          </Link>
        ))}
      </div>

      {result.data.length === 0 ? (
        <AdminEmptyState
          title={q || status ? "No orders match." : "No orders yet."}
          body={q || status ? "Try another filter or search." : "Orders placed on the storefront show up here."}
        />
      ) : (
        <table className="w-full border-collapse text-sm">
          <thead>
            <Eyebrow as="tr" className="border-b border-border text-left">
              <th className="py-3 pr-4">Order</th>
              <th className="py-3 pr-4">Placed</th>
              <th className="py-3 pr-4">Customer</th>
              <th className="py-3 pr-4">Status</th>
              <th className="py-3 pr-4">Payment</th>
              <th className="py-3 text-right">Total</th>
            </Eyebrow>
          </thead>
          <tbody>
            {result.data.map((o) => (
              <tr key={o.id} className="border-b border-border">
                <td className="py-3 pr-4 font-mono font-medium tracking-[0.04em]">
                  <Link href={`/admin/orders/${o.id}`} className="underline-offset-4 hover:underline">
                    {o.number}
                  </Link>
                </td>
                <td className="py-3 pr-4 text-muted-foreground tabular-nums">
                  {new Date(o.createdAt).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Addis_Ababa" })}
                </td>
                <td className="py-3 pr-4">
                  {o.customerName}
                  <span className="block text-xs text-muted-foreground">
                    {formatEthiopianPhone(o.phone)} · {o.subcity}
                  </span>
                </td>
                <td className="py-3 pr-4">{ORDER_STATUS_LABELS[o.status]}</td>
                <td className="py-3 pr-4 text-muted-foreground">
                  {PAYMENT_METHOD_LABELS[o.paymentMethod]} · {PAYMENT_STATUS_LABELS[o.paymentStatus]}
                </td>
                <td className="py-3 text-right tabular-nums">
                  {formatPrice(o.total)}
                  <span className="block text-xs text-muted-foreground">
                    {o.itemCount} {o.itemCount === 1 ? "item" : "items"}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {totalPages > 1 && (
        <div className="mt-6 flex items-center justify-between text-sm">
          {page > 1 ? (
            <Link href={href({ page: page - 1 })} className={actionLinkClassName}>
              ← Newer
            </Link>
          ) : (
            <span />
          )}
          <span className="text-muted-foreground tabular-nums">
            Page {page} of {totalPages}
          </span>
          {page < totalPages ? (
            <Link href={href({ page: page + 1 })} className={actionLinkClassName}>
              Older →
            </Link>
          ) : (
            <span />
          )}
        </div>
      )}
    </div>
  );
}
