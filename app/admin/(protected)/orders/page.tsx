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
import { ChevronRight } from "lucide-react";
import { PageHeader } from "@/app/admin/components/page-header";
import { SearchForm } from "@/app/admin/components/search-form";
import { FilterTabs } from "@/app/admin/components/filter-tabs";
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
      <PageHeader
        title="Orders"
        help="Open an order to confirm it, set a delivery time or message the customer."
        action={<SearchForm action="/admin/orders" q={q} label="Order number, name or phone" keep={{ status }} />}
      />

      <FilterTabs
        label="Filter by status"
        tabs={[
          { label: "All", href: href({ status: undefined }), active: !status },
          ...ORDER_STATUSES.map((s) => ({ label: ORDER_STATUS_LABELS[s], href: href({ status: s }), active: status === s })),
        ]}
      />

      {result.data.length === 0 ? (
        <AdminEmptyState
          title={q || status ? "No orders match." : "No orders yet."}
          body={q || status ? "Try another filter or search." : "Orders placed on the storefront show up here."}
        />
      ) : (
        <ul className="border-t border-border">
          {result.data.map((o) => (
            <li key={o.id} className="border-b border-border">
              <Link
                href={`/admin/orders/${o.id}`}
                className="grid grid-cols-[1fr_auto_1rem] items-center gap-x-4 gap-y-1 px-2 py-4 transition-colors hover:bg-muted lg:grid-cols-[1.3fr_1fr_1.2fr_auto_1rem]"
              >
                <span className="min-w-0">
                  <span className="block truncate font-medium">{o.customerName}</span>
                  <span className="block text-sm text-muted-foreground tabular-nums">
                    {formatEthiopianPhone(o.phone)} · {o.subcity}
                  </span>
                </span>
                <span className="order-4 col-span-3 text-sm lg:order-none lg:col-span-1">
                  <span className="block font-medium">{ORDER_STATUS_LABELS[o.status]}</span>
                  <span className="block text-muted-foreground">
                    {PAYMENT_METHOD_LABELS[o.paymentMethod]} · {PAYMENT_STATUS_LABELS[o.paymentStatus]}
                  </span>
                </span>
                <span className="order-5 col-span-3 text-xs text-muted-foreground lg:order-none lg:col-span-1">
                  <span className="block font-mono tracking-[0.04em]">{o.number}</span>
                  <span className="tabular-nums">
                    {new Date(o.createdAt).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Addis_Ababa" })}
                  </span>
                </span>
                <span className="text-right tabular-nums">
                  <span className="block font-medium">{formatPrice(o.total)}</span>
                  <span className="block text-xs text-muted-foreground">
                    {o.itemCount} {o.itemCount === 1 ? "item" : "items"}
                  </span>
                </span>
                <ChevronRight className="size-4 text-muted-foreground" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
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
