import Link from "next/link";
import { ViewTransition } from "react";
import type { ItemListItem } from "@/lib/api";
import { itemTitle, minPrice } from "@/lib/util/item";
import { formatPrice } from "@/lib/util/money";
import { DEFAULT_STOCK_BANDS, stockLevel, stockToneClass, totalStock, type StockBands } from "@/lib/util/stock";
import { ProductImage } from "../product-image";
import { Eyebrow } from "../ui/eyebrow";
import { LinkPending } from "../ui/link-pending";

export function ProductCard({
  item,
  lowStockThreshold,
  stockBands = DEFAULT_STOCK_BANDS,
  priority = false,
}: {
  item: ItemListItem;
  lowStockThreshold: number;
  stockBands?: StockBands;
  priority?: boolean;
}) {
  const title = itemTitle(item);
  const price = minPrice(item);
  const variants = item.itemVariants;
  const heroAsset = variants[0]?.assets?.[0]?.url;
  // Only says something once there are variants to sell; "Coming soon" covers the rest.
  const level = variants.length > 0 ? stockLevel(totalStock(variants), lowStockThreshold) : "in_stock";

  return (
    <Link href={`/watches/${item.id}`} transitionTypes={["nav-forward"]} className="group block">
      <div className="relative">
        <ViewTransition name={`item-image-${item.id}`} share="morph">
          <ProductImage
            brand={item.brand}
            src={heroAsset}
            placeholderKey={item.id}
            alt={`${item.brand} ${title}`}
            priority={priority}
            className={
              "transition-transform duration-500 group-hover:scale-[1.02]" + (level === "sold_out" ? " opacity-50 grayscale" : "")
            }
          />
        </ViewTransition>
        {level !== "in_stock" && (
          <span
            className={
              "absolute left-3 top-3 px-2 py-1 text-[10px] font-medium uppercase tracking-[0.12em] " +
              (level === "sold_out" ? "bg-foreground text-background" : `border border-border bg-background ${stockToneClass(totalStock(variants), stockBands) ?? "text-foreground"}`)
            }
          >
            {level === "sold_out" ? "Sold out" : "Only a few left"}
          </span>
        )}
        <LinkPending />
      </div>

      <div className="mt-3 flex items-start justify-between">
        <Eyebrow>
          {item.brand}
          {item.isDemo && <span className="ml-2 border border-border px-1.5 py-0.5">Demo listing</span>}
        </Eyebrow>
        {variants.length > 0 && (
          <div className="flex gap-1.5 pt-1">
            {variants.slice(0, 3).map((v) => (
              <div
                key={v.id}
                title={v.color}
                className="size-2.5 rounded-full border border-border"
                style={{ backgroundColor: cssColor(v.color) }}
              />
            ))}
          </div>
        )}
      </div>

      <div className="mt-1 flex items-baseline justify-between gap-2">
        <h3 className="line-clamp-1 text-base font-semibold">{title}</h3>
        {price !== undefined ? (
          <span className="shrink-0 text-sm font-medium tabular-nums">
            {formatPrice(price)}
          </span>
        ) : (
          <span className="shrink-0 text-[11px] uppercase tracking-[0.08em] text-muted-foreground">
            Coming soon
          </span>
        )}
      </div>
    </Link>
  );
}

function cssColor(name: string): string {
  if (/^#[0-9a-f]{3,8}$/i.test(name)) return name;
  const map: Record<string, string> = {
    black: "#171717",
    blue: "#1d4ed8",
    burgundy: "#7D1128",
    red: "#b91c1c",
    green: "#15803d",
    orange: "#ea580c",
    white: "#ffffff",
    silver: "#d4d4d8",
    gold: "#ca8a04",
    brown: "#78350f",
  };
  return map[name.toLowerCase()] ?? "#a1a1aa";
}
