import { Suspense } from "react";
import { CollectionsSkeleton } from "@/app/components/skeletons";
import type { Metadata } from "next";
import Link from "next/link";
import { cachedCategoriesWithCounts } from "@/lib/server/catalog";
import { ProductImage } from "@/app/components/product-image";
import { Eyebrow } from "@/app/components/ui/eyebrow";
import { PlaceholderPage } from "@/app/components/ui/placeholder-page";
import { pageMetadata } from "@/lib/seo/metadata";
import { LinkPending } from "@/app/components/ui/link-pending";
import { collectionPath } from "@/lib/util/slug";

export async function generateMetadata(): Promise<Metadata> {
  const names = (await cachedCategoriesWithCounts().catch(() => []))
    .filter((c) => c.itemCount > 0)
    .map((c) => c.name.toLowerCase());
  const styles = names.length > 0 ? `: ${names.join(", ")}` : "";
  return pageMetadata({
    title: "Collections",
    description: `Shop Doxa watches by style${styles}. Honest prices and clear specs on every model.`,
    path: "/collections",
  });
}
// Reads store settings or the catalog; rendered per request (the reads are cached).
export const dynamic = "force-dynamic";

/** Covers stream in behind a skeleton of the same grid. */
export default function CollectionsPage() {
  return (
    <Suspense fallback={<CollectionsSkeleton />}>
      <Collections />
    </Suspense>
  );
}

async function Collections() {
  const categories = (await cachedCategoriesWithCounts().catch(() => [])).filter((c) => c.itemCount > 0);

  if (categories.length === 0) {
    return (
      <PlaceholderPage
        eyebrow="Collections"
        title="Collections are coming."
        body="The catalog is still being stocked. Check back soon."
        cta={{ label: "Browse all watches", href: "/" }}
      />
    );
  }

  return (
    <div className="mx-auto w-full max-w-[1440px] px-6 py-16 md:px-12 lg:px-20">
      <Eyebrow className="mb-3">Collections</Eyebrow>
      <h1 className="mb-12 text-3xl font-semibold tracking-tight">Shop by style.</h1>
      <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((c) => (
          <Link key={c.id} href={collectionPath(c.name)} transitionTypes={["nav-forward"]} className="group block">
            <ProductImage
              brand={c.name}
              src={c.coverImage ?? undefined}
              placeholderKey={c.id}
              alt={`${c.name} watches`}
              className="transition-transform duration-500 group-hover:scale-[1.02]"
            />
            <div className="relative">
              <LinkPending />
            </div>
            <div className="mt-3 flex items-baseline justify-between">
              <h2 className="text-base font-semibold">{c.name}</h2>
              <Eyebrow className="tabular-nums">
                {c.itemCount} {c.itemCount === 1 ? "watch" : "watches"}
              </Eyebrow>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
