import Link from "next/link";
import { authApi } from "@/lib/api/endpoints/auth";
import { storeAdminApi } from "@/lib/api/endpoints/store-admin";
import { formatPrice } from "@/lib/util/money";
import { Card, cardClassName } from "@/app/components/ui/card";
import { Eyebrow, eyebrowBaseClassName } from "@/app/components/ui/eyebrow";

export default async function AdminDashboardPage() {
  const [admin, stats] = await Promise.all([authApi.me(), storeAdminApi.stats()]);

  const figures = [
    { label: "New orders", value: String(stats.pending), href: "/admin/orders?status=PENDING" },
    { label: "In progress", value: String(stats.inProgress), href: "/admin/orders" },
    { label: "Delivered sales", value: formatPrice(stats.deliveredRevenue), href: "/admin/orders?status=DELIVERED" },
  ];

  const cards = [
    { label: "Orders", href: "/admin/orders", description: "Confirm, deliver or cancel orders." },
    { label: "Items", href: "/admin/items", description: "Manage watches, variants, prices and stock." },
    { label: "Inventory", href: "/admin/inventory", description: "Count, adjust and follow stock changes." },
    { label: "Categories", href: "/admin/categories", description: "Manage catalog categories." },
    ...(admin.role === "SUPER_ADMIN"
      ? [
          { label: "Store settings", href: "/admin/settings", description: "Delivery, payment, contact and demo data." },
          { label: "Policies", href: "/admin/policies", description: "Returns, delivery, terms and privacy text." },
          { label: "Admin Users", href: "/admin/users", description: "Manage who can sign in as an admin." },
        ]
      : []),
  ];

  return (
    <div className="space-y-10">
      <div>
        <h1 className="mb-1 text-2xl font-semibold tracking-tight">Welcome, {admin.name ?? admin.email}</h1>
        <p className="text-sm text-muted-foreground">
          Signed in as {admin.role === "SUPER_ADMIN" ? "Super Admin" : "Editor"}.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {figures.map((f) => (
          <Link key={f.label} href={f.href} className={cardClassName + " transition-colors hover:bg-muted"}>
            <Eyebrow as="span" className="mb-2 block">
              {f.label}
            </Eyebrow>
            <span className="text-2xl font-semibold tabular-nums">{f.value}</span>
          </Link>
        ))}
      </div>

      {stats.lowStock.length > 0 && (
        <Card>
          <div className="mb-3 flex items-baseline justify-between gap-4">
            <Eyebrow as="h2">Low stock</Eyebrow>
            <Link href="/admin/inventory?filter=low" className={eyebrowBaseClassName + " text-muted-foreground hover:text-foreground"}>
              Inventory
            </Link>
          </div>
          <ul className="space-y-2 text-sm">
            {stats.lowStock.map((v) => (
              <li key={v.variantId} className="flex justify-between gap-4">
                <Link href={`/admin/items/${v.itemId}/variants/${v.variantId}/edit`} className="underline-offset-4 hover:underline">
                  {v.brand} · {v.name} · {v.color}
                </Link>
                <span className="tabular-nums text-muted-foreground">{v.stock === 0 ? "Sold out" : `${v.stock} left`}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((card) => (
          <Link key={card.href} href={card.href} className={cardClassName + " transition-colors hover:bg-muted"}>
            <h2 className="mb-1 text-sm font-medium uppercase tracking-[0.08em]">{card.label}</h2>
            <p className="text-sm text-muted-foreground">{card.description}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
