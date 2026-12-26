import { stockToneClass } from "@/lib/util/stock";
import Link from "next/link";
import { Boxes, ChevronRight, Plus, ShoppingBag } from "lucide-react";
import { buttonVariants } from "@/app/components/ui/button";
import { authApi } from "@/lib/api/endpoints/auth";
import { storeAdminApi } from "@/lib/api/endpoints/store-admin";
import { DASHBOARD_RANGES, RANGE_LABELS, parseRange } from "@/lib/server/dashboard/range";
import type { Kpi } from "@/lib/server/dashboard/service";
import { formatPrice } from "@/lib/util/money";
import { cardClassName } from "@/app/components/ui/card";
import { Eyebrow, eyebrowBaseClassName } from "@/app/components/ui/eyebrow";
import { BarChart } from "@/app/admin/components/charts/bar-chart";

type SearchParams = Promise<{ range?: string | string[] }>;

const ago = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Addis_Ababa" });

function Change({ kpi, period }: { kpi: Kpi; period: string }) {
  if (kpi.change === null) {
    return <span className="text-xs text-muted-foreground">{kpi.value > 0 ? "No earlier data to compare" : `vs previous ${period}`}</span>;
  }
  const arrow = kpi.change > 0 ? "▲" : kpi.change < 0 ? "▼" : "";
  return (
    <span className="text-xs text-muted-foreground tabular-nums">
      <span className="font-medium text-foreground">
        {arrow && <span aria-hidden>{arrow} </span>}
        {kpi.change > 0 ? "up " : kpi.change < 0 ? "down " : ""}
        {Math.abs(kpi.change)}%
      </span>{" "}
      vs previous {period}
    </span>
  );
}

export default async function AdminDashboardPage({ searchParams }: { searchParams: SearchParams }) {
  const { range: rangeParam } = await searchParams;
  const range = parseRange(typeof rangeParam === "string" ? rangeParam : undefined);
  const [admin, d, bands] = await Promise.all([authApi.me(), storeAdminApi.dashboard(range), storeAdminApi.settings()]);
  const period = RANGE_LABELS[range];

  const kpis = [
    { label: "Sales", value: formatPrice(d.kpis.sales.value), kpi: d.kpis.sales, href: "/admin/orders" },
    { label: "Orders", value: d.kpis.orders.value.toLocaleString("en-US"), kpi: d.kpis.orders, href: "/admin/orders" },
    { label: "Average order", value: formatPrice(d.kpis.averageOrder.value), kpi: d.kpis.averageOrder, href: "/admin/orders" },
    { label: "New subscribers", value: d.kpis.newSubscribers.value.toLocaleString("en-US"), kpi: d.kpis.newSubscribers, href: "/admin/subscribers" },
  ];

  const attention = [
    { label: "Orders to confirm", value: d.attention.newOrders, href: "/admin/orders?status=PENDING" },
    { label: "Unread messages", value: d.attention.unreadMessages, href: "/admin/messages?status=NEW" },
    {
      label: "Low stock",
      value: d.attention.lowStock,
      href: "/admin/inventory?filter=low",
      note: d.attention.soldOut > 0 ? `${d.attention.soldOut} sold out` : undefined,
    },
  ];

  const maxRevenue = Math.max(1, ...d.topProducts.map((p) => p.revenue));
  const firstName = (admin.name ?? admin.email).split(/[ @]/)[0];

  return (
    <div className="space-y-10">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Hi {firstName}</h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          {attention.some((a) => a.value > 0) ? "Here is what needs you today." : "Nothing is waiting on you right now."}
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          <Link href="/admin/items/new" className={buttonVariants({ size: "md" })}>
            <Plus className="size-4" aria-hidden /> Add a product
          </Link>
          <Link href="/admin/inventory" className={buttonVariants({ variant: "secondary", size: "md" })}>
            <Boxes className="size-4" aria-hidden /> Update stock
          </Link>
          <Link href="/admin/orders" className={buttonVariants({ variant: "secondary", size: "md" })}>
            <ShoppingBag className="size-4" aria-hidden /> See orders
          </Link>
        </div>
      </div>

      {/* Right now, whatever the range */}
      <div className="grid gap-px border border-border bg-border lg:grid-cols-3">
        {attention.map((a) => (
          <Link key={a.label} href={a.href} className="flex min-h-24 items-center gap-4 bg-background px-5 py-4 transition-colors hover:bg-muted">
            <span className={"text-4xl font-semibold tabular-nums " + (a.value === 0 ? "text-muted-foreground" : "")}>{a.value}</span>
            <span className="flex-1 text-sm font-medium">
              {a.label}
              {a.note && <span className="block text-xs font-normal text-muted-foreground">{a.note}</span>}
            </span>
            <ChevronRight className="size-4 text-muted-foreground" aria-hidden />
          </Link>
        ))}
      </div>

      <div className="flex flex-wrap items-end justify-between gap-4 border-t border-border pt-8">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">How the store is doing</h2>
          <p className="mt-1 text-sm text-muted-foreground">Cancelled orders are left out. Addis Ababa time.</p>
        </div>
        <nav aria-label="Date range" className="flex border border-border">
          {DASHBOARD_RANGES.map((r) => (
            <Link
              key={r}
              href={r === "30d" ? "/admin" : `/admin?range=${r}`}
              scroll={false}
              aria-current={r === range ? "page" : undefined}
              className={
                eyebrowBaseClassName +
                " flex min-h-11 items-center px-4 transition-colors " +
                (r === range ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground")
              }
            >
              {r.toUpperCase()}
            </Link>
          ))}
        </nav>
      </div>

      {/* Headline numbers for the chosen period */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((k) => (
          <Link key={k.label} href={k.href} className={cardClassName + " space-y-2 transition-colors hover:bg-muted"}>
            <Eyebrow as="span" className="block">
              {k.label}
            </Eyebrow>
            <span className="block text-2xl font-semibold tabular-nums">{k.value}</span>
            <Change kpi={k.kpi} period={period} />
          </Link>
        ))}
      </div>

      <section className={cardClassName + " space-y-6"}>
        <div className="flex items-baseline justify-between gap-4">
          <Eyebrow as="h2">Sales · last {period}</Eyebrow>
          <span className="text-sm font-medium tabular-nums">{formatPrice(d.kpis.sales.value)}</span>
        </div>
        <BarChart points={d.salesSeries} format="money" title={`Sales per ${d.unit}, last ${period}`} emptyText="No sales in this period yet" height={220} />
      </section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className={cardClassName + " space-y-6"}>
          <div className="flex items-baseline justify-between gap-4">
            <Eyebrow as="h2">Orders · last {period}</Eyebrow>
            <span className="text-sm font-medium tabular-nums">{d.kpis.orders.value}</span>
          </div>
          <BarChart points={d.ordersSeries} format="count" title={`Orders per ${d.unit}, last ${period}`} emptyText="No orders in this period yet" height={160} />
        </section>

        <section className={cardClassName + " space-y-5"}>
          <Eyebrow as="h2">Top watches · last {period}</Eyebrow>
          {d.topProducts.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">Nothing sold in this period yet.</p>
          ) : (
            <ol className="space-y-4">
              {d.topProducts.map((p) => (
                <li key={p.key} className="space-y-1.5">
                  <div className="flex items-baseline justify-between gap-4 text-sm">
                    {p.itemId ? (
                      <Link href={`/admin/items/${p.itemId}`} className="min-w-0 truncate underline-offset-4 hover:underline">
                        {p.brand} · {p.name}
                      </Link>
                    ) : (
                      <span className="min-w-0 truncate">
                        {p.brand} · {p.name}
                      </span>
                    )}
                    <span className="shrink-0 tabular-nums">{formatPrice(p.revenue)}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="h-1.5 flex-1 bg-muted">
                      <div className="h-full rounded-r-[4px] bg-foreground/90" style={{ width: `${(p.revenue / maxRevenue) * 100}%` }} />
                    </div>
                    <span className="w-14 shrink-0 text-right text-xs text-muted-foreground tabular-nums">
                      {p.units} sold
                    </span>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className={cardClassName + " space-y-3"}>
          <div className="flex items-baseline justify-between gap-4">
            <Eyebrow as="h2">Running low</Eyebrow>
            <Link href="/admin/inventory?filter=low" className={eyebrowBaseClassName + " text-muted-foreground hover:text-foreground"}>
              Inventory
            </Link>
          </div>
          {d.lowStock.length === 0 ? (
            <p className="text-sm text-muted-foreground">Everything is well stocked.</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {d.lowStock.map((v) => (
                <li key={v.variantId} className="flex justify-between gap-4">
                  <Link href={`/admin/items/${v.itemId}/variants/${v.variantId}/edit`} className="min-w-0 truncate underline-offset-4 hover:underline">
                    {v.brand} · {v.name} · {v.color}
                  </Link>
                  <span className={`shrink-0 font-medium tabular-nums ${stockToneClass(v.stock, bands) ?? "text-muted-foreground"}`}>{v.stock <= 0 ? "Sold out" : `${v.stock} left`}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className={cardClassName + " space-y-3"}>
          <div className="flex items-baseline justify-between gap-4">
            <Eyebrow as="h2">New messages</Eyebrow>
            <Link href="/admin/messages" className={eyebrowBaseClassName + " text-muted-foreground hover:text-foreground"}>
              Messages
            </Link>
          </div>
          {d.latestMessages.length === 0 ? (
            <p className="text-sm text-muted-foreground">You&apos;re all caught up.</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {d.latestMessages.map((m) => (
                <li key={m.id} className="flex justify-between gap-4">
                  <Link href={`/admin/messages/${m.id}`} className="min-w-0 truncate underline-offset-4 hover:underline">
                    <span className="font-medium">{m.name}</span> · {m.subject}
                  </Link>
                  <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{ago(m.createdAt)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <p className="text-xs text-muted-foreground">
        {d.attention.subscribers} newsletter {d.attention.subscribers === 1 ? "subscriber" : "subscribers"} in total.
      </p>
    </div>
  );
}
