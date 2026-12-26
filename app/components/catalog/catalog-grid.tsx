import type { StockBands } from "@/lib/util/stock";
import type { ItemListItem } from "@/lib/api";
import { totalStock } from "@/lib/util/stock";
import { ProductCard } from "./product-card";

export function CatalogGrid({
  items,
  lowStockThreshold,
  stockBands,
}: {
  items: ItemListItem[];
  lowStockThreshold: number;
  stockBands?: StockBands;
}) {
  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-24 text-center">
        <p className="text-sm text-muted-foreground">No watches match this view.</p>
        <p className="text-xs text-muted-foreground">
          Try removing a filter or searching for something else.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-x-6 gap-y-12 md:grid-cols-2 lg:grid-cols-3 lg:gap-x-8">
      {sortSoldOutLast(items).map((item, i) => (
        // The first row is above the fold on desktop: load it eagerly (LCP).
        <ProductCard key={item.id} item={item} lowStockThreshold={lowStockThreshold} stockBands={stockBands} priority={i < 3} />
      ))}
    </div>
  );
}

/** Keeps the page's order but moves sold-out watches (with variants) to the end. */
function sortSoldOutLast(items: ItemListItem[]): ItemListItem[] {
  const soldOut = (i: ItemListItem) => i.itemVariants.length > 0 && totalStock(i.itemVariants) === 0;
  return [...items.filter((i) => !soldOut(i)), ...items.filter(soldOut)];
}
