import { storeAdminApi } from "@/lib/api/endpoints/store-admin";
import { stockToneClass } from "@/lib/util/stock";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ImagePlus, Pencil, Plus } from "lucide-react";
import { categoriesApi, itemsApi } from "@/lib/api";
import { formatPrice } from "@/lib/util/money";
import { buttonVariants } from "@/app/components/ui/button";
import { ProductImage } from "@/app/components/product-image";
import { actionLinkClassName } from "@/app/components/ui/text-link";
import { PageHeader } from "@/app/admin/components/page-header";
import { ItemForm } from "../new/item-form";
import { DeleteItemButton, DeleteVariantButton, DemoToggle } from "./item-actions";

export default async function AdminItemPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [item, categories, bands] = await Promise.all([
    itemsApi.details(id, { revalidate: 0 }).catch(() => null),
    categoriesApi.list({ revalidate: 0 }),
    storeAdminApi.settings(),
  ]);
  if (!item) notFound();

  return (
    <div className="space-y-12">
      <div>
        <Link href="/admin/items" className={actionLinkClassName + " mb-4 inline-block"}>
          Back to products
        </Link>
        <PageHeader
          title={item.variants[0]?.name ?? item.brand}
          help={`${item.brand} · ${item.category.name}`}
          action={
            <Link href={`/watches/${item.id}`} className={buttonVariants({ variant: "secondary" })}>
              View in store
            </Link>
          }
        />
      </div>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-lg font-semibold tracking-tight">Colours, price and photos</h2>
          <Link href={`/admin/items/${item.id}/variants/new`} className={buttonVariants({ size: "sm" })}>
            <Plus className="size-4" aria-hidden /> Add a colour
          </Link>
        </div>
        {item.variants.length === 0 ? (
          <p className="border border-border p-4 text-sm">Add a colour with a price so shoppers can buy this.</p>
        ) : (
          <ul className="border-t border-border">
            {item.variants.map((v) => (
              <li key={v.id} className="flex flex-wrap items-center gap-4 border-b border-border py-4">
                <ProductImage brand={item.brand} src={v.assets[0]} alt="" sizes="80px" placeholderKey={v.id} className="size-20 shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{v.color}</p>
                  <p className="text-sm tabular-nums text-muted-foreground">
                    {formatPrice(v.price)} · <span className={stockToneClass(v.stockQuantity, bands)}>
                      {v.stockQuantity === 0 ? "Sold out" : `${v.stockQuantity} in stock`}
                    </span>{" "}
                    ·{" "}
                    {v.assets.length === 0 ? "No photos yet" : `${v.assets.length} ${v.assets.length === 1 ? "photo" : "photos"}`}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Link href={`/admin/items/${item.id}/variants/${v.id}/edit`} className={buttonVariants({ variant: "secondary", size: "sm" })}>
                    <Pencil className="size-4" aria-hidden /> Price and stock
                  </Link>
                  <Link href={`/admin/items/${item.id}/variants/${v.id}/assets`} className={buttonVariants({ variant: "secondary", size: "sm" })}>
                    <ImagePlus className="size-4" aria-hidden /> Photos
                  </Link>
                  <DeleteVariantButton variantId={v.id} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="max-w-xl space-y-5 border-t border-foreground pt-5">
        <h2 className="text-lg font-semibold tracking-tight">Product details</h2>
        <ItemForm categories={categories} item={{ id: item.id, brand: item.brand, categoryId: item.category.id, description: item.description }} />
        <DemoToggle itemId={item.id} isDemo={item.isDemo} />
      </section>

      <section className="max-w-xl space-y-3 border-t border-border pt-5">
        <h2 className="text-lg font-semibold tracking-tight">Delete this product</h2>
        <p className="text-sm text-muted-foreground">Removes it and its photos from the store. Past orders keep their record.</p>
        <DeleteItemButton itemId={item.id} />
      </section>
    </div>
  );
}
