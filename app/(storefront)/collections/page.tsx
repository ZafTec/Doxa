import type { Metadata } from "next";
import Link from "next/link";
import { cachedCategoriesWithCounts } from "@/lib/server/catalog";
import { ProductImage } from "@/app/components/product-image";
import { Eyebrow } from "@/app/components/ui/eyebrow";
import { PlaceholderPage } from "@/app/components/ui/placeholder-page";

export const metadata: Metadata = { title: "Collections" };
// Reads store settings or the catalog; rendered per request (the reads are cached).
export const dynamic = "force-dynamic";

export default async function CollectionsPage() {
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
    <main className="mx-auto w-full max-w-[1440px] px-6 py-16 md:px-12 lg:px-20">
      <Eyebrow className="mb-3">Collections</Eyebrow>
      <h1 className="mb-12 text-3xl font-semibold tracking-tight">Shop by style.</h1>
      <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((c) => (
          <Link key={c.id} href={`/?category=${encodeURIComponent(c.name)}`} className="group block">
            <ProductImage
              brand={c.name}
              src={c.coverImage ?? undefined}
              placeholderKey={c.id}
              alt={c.name}
              className="transition-transform duration-500 group-hover:scale-[1.02]"
            />
            <div className="mt-3 flex items-baseline justify-between">
              <h2 className="text-base font-semibold">{c.name}</h2>
              <Eyebrow className="tabular-nums">
                {c.itemCount} {c.itemCount === 1 ? "watch" : "watches"}
              </Eyebrow>
            </div>
          </Link>
        ))}
      </div>
    </main>
  );
}
