import { DEFAULT_LOW_STOCK_THRESHOLD } from "@/lib/util/stock";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ApiError, itemsApi } from "@/lib/api";
import { Breadcrumbs } from "@/app/components/pdp/breadcrumbs";
import { ProductDetails } from "@/app/components/pdp/product-details";
import { Related, RelatedSkeleton } from "@/app/components/pdp/related";
import { Suspense, ViewTransition } from "react";
import { siteConfig } from "@/lib/seo/config";
import { noindex, pageMetadata } from "@/lib/seo/metadata";
import { breadcrumbJsonLd, productJsonLd, type Crumb } from "@/lib/seo/json-ld";
import { collectionPath } from "@/lib/util/slug";
import { JsonLd } from "@/app/components/json-ld";
import { cachedStoreSettings } from "@/lib/server/catalog";
import { paymentSummary } from "@/lib/util/store-copy";
import type { ItemDetails, ItemDetailsVariant } from "@/lib/api";

type Params = Promise<{ id: string }>;

/** Same pick the page body uses - kept in one place so metadata and markup can't disagree. */
function pickDefaultVariant(details: ItemDetails): ItemDetailsVariant | undefined {
  return details.variants.find((variant) => variant.stockQuantity > 0) ?? details.variants[0];
}

async function loadDetails(id: string): Promise<ItemDetails | null> {
  return itemsApi.details(id).catch((err) => {
    if (err instanceof ApiError && err.status === 404) return null;
    throw err;
  });
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { id } = await params;
  // Same cached read as the page body below, so this costs no extra query.
  const details = await loadDetails(id);
  if (!details) return { title: "Watch not found", robots: noindex };

  const variant = pickDefaultVariant(details);
  const title = variant ? `${details.brand} ${variant.name}` : details.brand;
  const rawDescription = variant?.description?.trim() || details.description.trim();
  const keywords = Array.from(
    new Set(
      [details.brand, details.category.name, variant?.color, "watch", "watches", ...siteConfig.baseKeywords.slice(3)].filter(
        (v): v is string => Boolean(v),
      ),
    ),
  );

  // The share card comes from ./opengraph-image.tsx (photo, name, price).
  return pageMetadata({
    title,
    description: `${title}: ${rawDescription}`,
    path: `/watches/${id}`,
    ownImage: true,
    keywords,
  });
}

export default async function ProductPage({ params }: { params: Params }) {
  const { id } = await params;

  const details = await loadDetails(id);

  if (!details) notFound();

  const defaultVariant = pickDefaultVariant(details);
  const categoryName = details.category.name;
  const path = `/watches/${id}`;
  const crumbs: Crumb[] = [
    { label: "Watches", href: "/" },
    ...(categoryName ? [{ label: categoryName, href: collectionPath(categoryName) }] : []),
    { label: defaultVariant ? `${details.brand} ${defaultVariant.name}` : details.brand },
  ];

  const settings = await cachedStoreSettings().catch(() => null);
  const delivery = settings
    ? {
        area: settings.deliveryArea,
        deliveryFee: settings.deliveryFee,
        freeDeliveryThreshold: settings.freeDeliveryThreshold,
        payment: paymentSummary(settings),
      }
    : null;

  return (
    <div className="mx-auto w-full max-w-[1440px] px-6 pt-12 pb-24 md:px-12 lg:px-20">
      <JsonLd data={[productJsonLd(details, path), breadcrumbJsonLd(crumbs, path)]} />

      <Breadcrumbs crumbs={crumbs} />

      <ProductDetails
        details={details}
        delivery={delivery}
        lowStockThreshold={settings?.lowStockThreshold ?? DEFAULT_LOW_STOCK_THRESHOLD}
        stockBands={settings ?? undefined}
      />

      {/* Streams in after the product, so the page (and the image morph)
          never waits on it; the row slides up when it lands. */}
      <Suspense
        fallback={
          <ViewTransition exit="reveal-out">
            <RelatedSkeleton />
          </ViewTransition>
        }
      >
        <ViewTransition enter="reveal-in" default="none">
          <RelatedWatches brand={details.brand} excludeId={id} />
        </ViewTransition>
      </Suspense>
    </div>
  );
}

async function RelatedWatches({ brand, excludeId }: { brand: string; excludeId: string }) {
  const related = await itemsApi
    .list({ brand: [brand], pageNumber: 0, pageSize: 5 })
    .then((res) => res.data.filter((i) => i.id !== excludeId).slice(0, 4))
    .catch(() => []);
  return <Related items={related} />;
}
