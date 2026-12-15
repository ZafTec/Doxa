import Link from "next/link";
import { notFound } from "next/navigation";
import { categoriesApi, itemsApi } from "@/lib/api";
import { formatPrice } from "@/lib/util/money";
import { buttonVariants } from "@/app/components/ui/button";
import { Eyebrow, eyebrowBaseClassName } from "@/app/components/ui/eyebrow";
import { ItemForm } from "../new/item-form";
import { DeleteItemButton, DeleteVariantButton, DemoToggle } from "./item-actions";

export default async function AdminItemPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [item, categories] = await Promise.all([
    itemsApi.details(id, { revalidate: 0 }).catch(() => null),
    categoriesApi.list({ revalidate: 0 }),
  ]);
  if (!item) notFound();

  return (
    <div className="space-y-12">
      <div className="flex items-center justify-between">
        <div>
          <Link
            href="/admin/items"
            className={eyebrowBaseClassName + " mb-3 inline-block text-muted-foreground hover:text-foreground"}
          >
            ← Items
          </Link>
          <h1 className="text-2xl font-semibold tracking-tight">{item.brand}</h1>
        </div>
        <div className="flex items-center gap-6">
          <Link
            href={`/watches/${item.id}`}
            className={eyebrowBaseClassName + " text-muted-foreground hover:text-foreground"}
          >
            View in store
          </Link>
          <DeleteItemButton itemId={item.id} />
        </div>
      </div>

      <section className="max-w-lg space-y-6">
        <Eyebrow as="h2">Details</Eyebrow>
        <ItemForm
          categories={categories}
          item={{ id: item.id, brand: item.brand, categoryId: item.category.id, description: item.description }}
        />
        <DemoToggle itemId={item.id} isDemo={item.isDemo} />
      </section>

      <section>
        <div className="mb-4 flex items-center justify-between">
          <Eyebrow as="h2">Variants</Eyebrow>
          <Link href={`/admin/items/${item.id}/variants/new`} className={buttonVariants({ size: "xs" })}>
            Add variant
          </Link>
        </div>
        {item.variants.length === 0 ? (
          <p className="text-sm text-muted-foreground">No variants yet, so shoppers can&apos;t buy this item.</p>
        ) : (
          <table className="w-full border-collapse text-sm">
            <thead>
              <Eyebrow as="tr" className="border-b border-border text-left">
                <th className="py-3 pr-4">Name</th>
                <th className="py-3 pr-4">Color</th>
                <th className="py-3 pr-4 text-right">Price</th>
                <th className="py-3 pr-4 text-right">Stock</th>
                <th className="py-3 pr-4 text-right">Images</th>
                <th className="py-3" />
              </Eyebrow>
            </thead>
            <tbody>
              {item.variants.map((v) => (
                <tr key={v.id} className="border-b border-border">
                  <td className="py-3 pr-4 font-medium">{v.name}</td>
                  <td className="py-3 pr-4 text-muted-foreground">{v.color}</td>
                  <td className="py-3 pr-4 text-right tabular-nums">{formatPrice(v.price)}</td>
                  <td className="py-3 pr-4 text-right tabular-nums">{v.stockQuantity}</td>
                  <td className="py-3 pr-4 text-right tabular-nums">
                    <Link
                      href={`/admin/items/${item.id}/variants/${v.id}/assets`}
                      className="underline decoration-border underline-offset-4 hover:decoration-foreground"
                    >
                      {v.assets.length}
                    </Link>
                  </td>
                  <td className="py-3">
                    <div className="flex items-center justify-end gap-4">
                      <Link
                        href={`/admin/items/${item.id}/variants/${v.id}/edit`}
                        className={eyebrowBaseClassName + " text-muted-foreground hover:text-foreground"}
                      >
                        Edit
                      </Link>
                      <DeleteVariantButton variantId={v.id} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
