import Link from "next/link";
import { ChevronRight, Plus } from "lucide-react";
import { itemsApi } from "@/lib/api";
import { storeAdminApi } from "@/lib/api/endpoints/store-admin";
import { stockToneClass } from "@/lib/util/stock";
import { buttonVariants } from "@/app/components/ui/button";
import { ProductImage } from "@/app/components/product-image";
import { AdminEmptyState } from "@/app/admin/components/empty-state";
import { PageHeader } from "@/app/admin/components/page-header";
import { formatPrice } from "@/lib/util/money";

export default async function AdminItemsPage() {
  const [{ data: items }, bands] = await Promise.all([
    itemsApi.list({ pageSize: 100 }, { revalidate: 0 }),
    storeAdminApi.settings(),
  ]);

  return (
    <div>
      <PageHeader
        title="Products"
        help="Open a product to change its photos, price, colours or description."
        action={
          <Link href="/admin/items/new" className={buttonVariants({ size: "md" })}>
            <Plus className="size-4" aria-hidden /> Add a product
          </Link>
        }
      />

      {items.length === 0 ? (
        <AdminEmptyState title="No products yet." body={'Use "Add a product" above to start the catalog.'} />
      ) : (
        <ul className="border-t border-border">
          {items.map((item) => {
            const variants = item.itemVariants ?? [];
            const first = variants[0];
            const name = first && first.name !== "Does not have a name" ? first.name : item.brand;
            const stock = variants.reduce((sum, v) => sum + v.stockQuantity, 0);
            return (
              <li key={item.id} className="border-b border-border">
                <Link href={`/admin/items/${item.id}`} className="flex items-center gap-4 px-2 py-3 transition-colors hover:bg-muted">
                  <ProductImage
                    brand={item.brand}
                    src={first?.assets?.[0]?.url}
                    alt=""
                    sizes="64px"
                    placeholderKey={item.id}
                    className="size-16 shrink-0"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{name}</span>
                    <span className="block truncate text-sm text-muted-foreground">
                      {item.brand}
                      {item.isDemo ? " · demo" : ""} · {variants.length} {variants.length === 1 ? "colour" : "colours"}
                    </span>
                  </span>
                  <span className="shrink-0 text-right text-sm tabular-nums">
                    <span className="block font-medium">{first ? formatPrice(first.price) : "No price"}</span>
                    <span className={`block ${stockToneClass(stock, bands) ?? "text-muted-foreground"}`}>{stock === 0 ? "Sold out" : `${stock} in stock`}</span>
                  </span>
                  <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
