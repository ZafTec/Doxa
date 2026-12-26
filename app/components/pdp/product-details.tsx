"use client";

import type { StockBands } from "@/lib/util/stock";
import { startTransition, useState } from "react";
import type { ItemDetails } from "@/lib/api";
import { Gallery } from "./gallery";
import { PurchasePanel, type Delivery } from "./purchase-panel";
import { SpecList } from "./spec-list";

export function ProductDetails({
  details,
  delivery,
  lowStockThreshold,
  stockBands,
}: {
  details: ItemDetails;
  delivery: Delivery | null;
  lowStockThreshold: number;
  stockBands?: StockBands;
}) {
  const initialVariant =
    details.variants.find((variant) => variant.stockQuantity > 0) ?? details.variants[0];
  const [selectedVariantId, setSelectedVariantId] = useState<string | undefined>(
    initialVariant?.id,
  );
  const selectedVariant =
    details.variants.find((variant) => variant.id === selectedVariantId) ?? initialVariant;

  return (
    <div className="grid grid-cols-1 gap-16 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-24">
      <Gallery
        key={selectedVariant?.id ?? details.id}
        brand={details.brand}
        title={`${details.brand} ${selectedVariant?.name ?? details.description}`}
        assets={selectedVariant?.assets ?? []}
        placeholderKey={details.id}
      />
      <div className="space-y-12">
        <PurchasePanel
          itemId={details.id}
          brand={details.brand}
          description={details.description}
          variants={details.variants}
          selectedVariantId={selectedVariant?.id}
          onVariantSelect={(id) => startTransition(() => setSelectedVariantId(id))}
          delivery={delivery}
          isDemo={details.isDemo}
          lowStockThreshold={lowStockThreshold}
          stockBands={stockBands}
        />
        <SpecList
          brand={details.brand}
          variants={details.variants}
          selectedVariantId={selectedVariant?.id}
        />
      </div>
    </div>
  );
}
