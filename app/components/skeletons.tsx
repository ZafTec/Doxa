import { Skeleton, SkeletonText, LoadingRegion } from "./ui/skeleton";
import { Eyebrow } from "./ui/eyebrow";

/*
 * Storefront loading states. Each keeps the footprint of what it stands in
 * for (same container, grid and image ratios) so nothing jumps when the
 * real content lands. The product page has none on purpose: its image morph
 * needs the real gallery in the first frame (DESIGN.md "Loading").
 */

/** One product card: square image, brand, title and price lines. */
export function ProductCardSkeleton() {
  return (
    <div>
      <Skeleton className="aspect-square w-full" />
      <div className="mt-3 flex items-start justify-between">
        <SkeletonText size="eyebrow" className="w-20" />
        <div className="flex gap-1.5 pt-1">
          <Skeleton className="size-2.5 rounded-full" />
          <Skeleton className="size-2.5 rounded-full" />
        </div>
      </div>
      <div className="mt-2 flex items-baseline justify-between gap-2">
        <SkeletonText className="h-4 w-40" />
        <SkeletonText className="w-16" />
      </div>
    </div>
  );
}

/** The catalog grid: same columns and gaps as CatalogGrid. */
export function CatalogGridSkeleton({ count = 9 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 gap-x-6 gap-y-12 md:grid-cols-2 lg:grid-cols-3 lg:gap-x-8">
      {Array.from({ length: count }).map((_, i) => (
        <ProductCardSkeleton key={i} />
      ))}
    </div>
  );
}

/** Home catalog below the hero: filter row, result bar, grid. */
export function CatalogSectionSkeleton() {
  return (
    <LoadingRegion label="Loading watches">
      <div className="border-b border-border">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-6 py-3 md:px-12 lg:px-20">
          <div className="flex gap-3">
            <Skeleton className="h-7 w-24" />
            <Skeleton className="h-7 w-28" />
          </div>
          <Skeleton className="h-9 w-56" />
        </div>
      </div>
      <div className="mx-auto flex max-w-[1440px] items-center justify-between px-6 py-4 md:px-12 lg:px-20">
        <SkeletonText size="eyebrow" className="w-28" />
      </div>
      <section className="mx-auto w-full max-w-[1440px] px-6 py-16 md:px-12 lg:px-20">
        <CatalogGridSkeleton />
      </section>
    </LoadingRegion>
  );
}

/** Collections index: heading and a grid of cover tiles. */
export function CollectionsSkeleton() {
  return (
    <div className="mx-auto w-full max-w-[1440px] px-6 py-16 md:px-12 lg:px-20">
      <Eyebrow className="mb-3">Collections</Eyebrow>
      <h1 className="mb-12 text-3xl font-semibold tracking-tight">Shop by style.</h1>
      <LoadingRegion label="Loading collections" className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i}>
            <Skeleton className="aspect-square w-full" />
            <div className="mt-3 flex items-baseline justify-between">
              <SkeletonText className="h-4 w-28" />
              <SkeletonText size="eyebrow" className="w-16" />
            </div>
          </div>
        ))}
      </LoadingRegion>
    </div>
  );
}

/** A collection's grid and pagination, under its (already known) header. */
export function CollectionGridSkeleton() {
  return (
    <LoadingRegion label="Loading watches">
      <CatalogGridSkeleton count={6} />
    </LoadingRegion>
  );
}

/** Order page: number hero, progress tracker, lines and delivery details. */
export function OrderSkeleton() {
  return (
    <LoadingRegion label="Loading your order" className="mx-auto w-full max-w-[880px] space-y-12 px-6 py-16 md:px-12">
      <div className="space-y-4">
        <SkeletonText size="eyebrow" className="w-28" />
        <Skeleton className="h-12 w-72 max-w-full" />
        <SkeletonText className="w-96 max-w-full" />
      </div>
      <div className="border border-border p-6">
        <div className="flex justify-between gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="flex flex-1 flex-col items-center gap-3">
              <Skeleton className="size-9 rounded-full" />
              <SkeletonText size="eyebrow" className="w-16" />
            </div>
          ))}
        </div>
      </div>
      <div className="grid gap-10 md:grid-cols-[1fr_260px]">
        <div className="space-y-4">
          <SkeletonText size="eyebrow" className="w-20" />
          {Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="flex gap-3 border-b border-border py-3">
              <Skeleton className="size-16 shrink-0" />
              <div className="flex-1 space-y-2">
                <SkeletonText className="w-48" />
                <SkeletonText size="eyebrow" className="w-24" />
              </div>
              <SkeletonText className="w-16" />
            </div>
          ))}
        </div>
        <div className="space-y-3 border border-border p-6">
          <SkeletonText size="eyebrow" className="w-24" />
          <SkeletonText className="w-40" />
          <SkeletonText className="w-32" />
          <SkeletonText className="w-44" />
        </div>
      </div>
    </LoadingRegion>
  );
}

/** Checkout form and order summary, before the saved bag is read. */
export function CheckoutFormSkeleton() {
  return (
    <LoadingRegion label="Loading your bag" className="grid gap-12 lg:grid-cols-[1fr_400px]">
      <div className="space-y-10">
        {[4, 3].map((fields, s) => (
          <div key={s} className="space-y-5">
            <SkeletonText size="eyebrow" className="w-28" />
            {Array.from({ length: fields }).map((_, i) => (
              <div key={i} className="space-y-2">
                <SkeletonText size="eyebrow" className={i % 2 ? "w-16" : "w-24"} />
                <Skeleton className="h-12 w-full" />
              </div>
            ))}
          </div>
        ))}
        <div className="space-y-4">
          <SkeletonText size="eyebrow" className="w-24" />
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
        </div>
      </div>
      <div className="space-y-6 self-start border border-border p-6">
        <SkeletonText size="eyebrow" className="w-24" />
        {Array.from({ length: 2 }).map((_, i) => (
          <div key={i} className="flex gap-3">
            <Skeleton className="size-16 shrink-0" />
            <div className="flex-1 space-y-2 pt-1">
              <SkeletonText className="w-40" />
              <SkeletonText size="eyebrow" className="w-24" />
            </div>
          </div>
        ))}
        <div className="space-y-3 border-t border-border pt-4">
          <SkeletonText className="w-full" />
          <SkeletonText className="w-full" />
        </div>
        <Skeleton className="h-12 w-full" />
      </div>
    </LoadingRegion>
  );
}

/** Whole checkout page (heading and intro come from store settings). */
export function CheckoutSkeleton() {
  return (
    <div className="mx-auto w-full max-w-[1200px] px-6 py-16 md:px-12">
      <h1 className="mb-2 text-3xl font-semibold tracking-tight">Checkout</h1>
      <SkeletonText className="mb-12 w-96 max-w-full" />
      <CheckoutFormSkeleton />
    </div>
  );
}

/** Text pages (help, legal, newsletter): heading and paragraphs. */
export function TextPageSkeleton() {
  return (
    <LoadingRegion label="Loading page" className="mx-auto w-full max-w-[720px] space-y-8 px-6 py-16">
      <div className="space-y-4">
        <SkeletonText size="eyebrow" className="w-24" />
        <SkeletonText size="headline" className="w-80 max-w-full" />
      </div>
      {Array.from({ length: 3 }).map((_, p) => (
        <div key={p} className="space-y-3">
          <SkeletonText className="w-full" />
          <SkeletonText className="w-full" />
          <SkeletonText className={p % 2 ? "w-2/3" : "w-4/5"} />
        </div>
      ))}
    </LoadingRegion>
  );
}
