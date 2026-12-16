import Link from "next/link";
import { storeAdminApi } from "@/lib/api/endpoints/store-admin";
import { STOCK_REASON_LABELS } from "@/lib/content/inventory";
import { listInventoryQuerySchema } from "@/lib/server/inventory/schema";
import { stockLabel } from "@/lib/util/stock";
import { formatPrice } from "@/lib/util/money";
import { badgeVariants } from "@/app/components/ui/badge";
import { Eyebrow, eyebrowBaseClassName } from "@/app/components/ui/eyebrow";
import { Input } from "@/app/components/ui/input";
import { AdminEmptyState } from "@/app/admin/components/empty-state";
import { StockControl } from "./stock-control";
import { actionLinkClassName, textLinkClassName } from "@/app/components/ui/text-link";

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

const when = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Africa/Addis_Ababa",
});

export default async function AdminInventoryPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const query = listInventoryQuerySchema.parse({ filter: one(sp.filter), q: one(sp.q) || undefined, page: one(sp.page) });
  const [inv, movements] = await Promise.all([storeAdminApi.inventory(query), storeAdminApi.stockMovements(30)]);
  const totalPages = Math.max(1, Math.ceil(inv.totalCount / inv.pageSize));
  const page = query.page ?? 1;

  const href = (next: { filter?: string; page?: number }) => {
    const params = new URLSearchParams();
    const f = "filter" in next ? next.filter : query.filter;
    if (f && f !== "all") params.set("filter", f);
    if (query.q) params.set("q", query.q);
    if (next.page && next.page > 1) params.set("page", String(next.page));
    const qs = params.toString();
    return qs ? `/admin/inventory?${qs}` : "/admin/inventory";
  };

  const filters = [
    { key: "all", label: `All · ${inv.counts.all}` },
    { key: "low", label: `Low · ${inv.counts.low}` },
    { key: "out", label: `Sold out · ${inv.counts.out}` },
  ];
  const active = query.filter ?? "all";

  return (
    <div className="space-y-12">
      <div>
        <div className="mb-2 flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-2xl font-semibold tracking-tight">Inventory</h1>
          <form action="/admin/inventory" className="flex items-center gap-2">
            {query.filter && <input type="hidden" name="filter" value={query.filter} />}
            <Input compact name="q" defaultValue={query.q} placeholder="Brand, model or colour" className="w-56" />
            <button type="submit" className={eyebrowBaseClassName + " text-muted-foreground hover:text-foreground"}>
              Search
            </button>
          </form>
        </div>
        <p className="mb-6 text-sm text-muted-foreground">
          {inv.counts.units} watches in stock across {inv.counts.all} variants. Low means {inv.threshold} or fewer
          {inv.threshold === 0 ? " (turned off)" : ""}; change it in Store settings. Orders take stock and
          cancelling puts it back, so you only adjust here after a delivery from a supplier, a count, or damage.
        </p>

        <div className="mb-6 flex flex-wrap gap-2">
          {filters.map((f) => (
            <Link key={f.key} href={href({ filter: f.key })} className={badgeVariants({ variant: active === f.key ? "solid" : "outline" })}>
              {f.label}
            </Link>
          ))}
        </div>

        {inv.rows.length === 0 ? (
          <AdminEmptyState
            title={query.q || query.filter ? "Nothing matches." : "No variants yet."}
            body={query.q || query.filter ? "Try another filter or search." : "Add items and variants to track their stock."}
          />
        ) : (
          <table className="w-full border-collapse text-sm">
            <thead>
              <Eyebrow as="tr" className="border-b border-border text-left">
                <th className="py-3 pr-4">Variant</th>
                <th className="hidden py-3 pr-4 md:table-cell">Price</th>
                <th className="py-3 pr-4">Shoppers see</th>
                <th className="py-3 text-right">Stock</th>
              </Eyebrow>
            </thead>
            <tbody>
              {inv.rows.map((r) => (
                <tr key={r.variantId} className="border-b border-border align-top">
                  <td className="py-3 pr-4">
                    <Link href={`/admin/items/${r.itemId}`} className="font-medium underline-offset-4 hover:underline">
                      {r.brand}
                    </Link>
                    <span className="block text-muted-foreground">
                      {r.name} · {r.color}
                      {r.isDemo ? " · demo" : ""}
                    </span>
                    {r.lastChangeAt && (
                      <span className="block text-xs text-muted-foreground">Last change {when.format(new Date(r.lastChangeAt))}</span>
                    )}
                  </td>
                  <td className="hidden py-3 pr-4 tabular-nums md:table-cell">{formatPrice(r.price)}</td>
                  <td className="py-3 pr-4">
                    <span className={badgeVariants({ variant: r.stock <= 0 ? "solid" : r.stock <= inv.threshold ? "outline" : "subtle" })}>
                      {stockLabel(r.stock, inv.threshold)}
                    </span>
                  </td>
                  <td className="py-3">
                    <StockControl key={`${r.variantId}:${r.stock}`} variantId={r.variantId} stock={r.stock} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {totalPages > 1 && (
          <div className="mt-6 flex justify-between text-sm">
            {page > 1 ? <Link href={href({ page: page - 1 })} className={actionLinkClassName}>Previous</Link> : <span />}
            <span className="text-muted-foreground">
              Page {page} of {totalPages}
            </span>
            {page < totalPages ? <Link href={href({ page: page + 1 })} className={actionLinkClassName}>Next</Link> : <span />}
          </div>
        )}
      </div>

      <section>
        <Eyebrow as="h2" className="mb-4 block">
          Recent stock changes
        </Eyebrow>
        {movements.length === 0 ? (
          <p className="text-sm text-muted-foreground">No changes yet. Orders, cancellations and adjustments show up here.</p>
        ) : (
          <ul className="divide-y divide-border border-y border-border text-sm">
            {movements.map((m) => (
              <li key={m.id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-3">
                <span>
                  <span className="font-medium tabular-nums">
                    {m.change > 0 ? `+${m.change}` : m.change}
                  </span>{" "}
                  {m.label}
                  <span className="block text-xs text-muted-foreground">
                    {STOCK_REASON_LABELS[m.reason]}
                    {m.orderNumber && m.orderId ? (
                      <>
                        {" "}
                        <Link href={`/admin/orders/${m.orderId}`} className={textLinkClassName}>
                          {m.orderNumber}
                        </Link>
                      </>
                    ) : null}
                    {m.actor ? ` · ${m.actor}` : ""}
                    {m.note ? ` · ${m.note}` : ""}
                  </span>
                </span>
                <span className="text-xs text-muted-foreground tabular-nums">
                  {m.stockAfter} left · {when.format(new Date(m.createdAt))}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
