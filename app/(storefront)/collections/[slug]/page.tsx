import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { itemsApi } from "@/lib/api";
import { cachedStoreSettings } from "@/lib/server/catalog";
import { CatalogGrid } from "@/app/components/catalog/catalog-grid";
import { GridTransition } from "@/app/components/catalog/grid-transition";
import { Pagination } from "@/app/components/catalog/pagination";
import { Breadcrumbs } from "@/app/components/pdp/breadcrumbs";
import { JsonLd } from "@/app/components/json-ld";
import { Eyebrow } from "@/app/components/ui/eyebrow";
import { breadcrumbJsonLd, collectionJsonLd, type Crumb } from "@/lib/seo/json-ld";
import { noindex, pageMetadata } from "@/lib/seo/metadata";
import { collectionPath } from "@/lib/util/slug";
import { DEFAULT_LOW_STOCK_THRESHOLD } from "@/lib/util/stock";
import { collectionDescription, loadCollection } from "./data";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string | string[] }>;
};

const PAGE_SIZE = 12;

export const dynamic = "force-dynamic";

function pageFrom(raw: string | string[] | undefined): number {
  const value = Array.isArray(raw) ? raw[0] : raw;
  return Math.max(1, parseInt(value ?? "1", 10) || 1);
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const collection = await loadCollection(slug);
  if (!collection) return { title: "Collection not found", robots: noindex };

  const page = pageFrom(sp.page);
  const base = collectionPath(collection.name);
  return pageMetadata({
    title: page > 1 ? `${collection.name} watches, page ${page}` : `${collection.name} watches`,
    description: collectionDescription(collection.name, collection.itemCount),
    path: page > 1 ? `${base}?page=${page}` : base,
    ownImage: true,
    keywords: [collection.name, `${collection.name} watches`, "watches Addis Ababa", "Doxa"],
  });
}

export default async function CollectionPage({ params, searchParams }: Props) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const collection = await loadCollection(slug);
  if (!collection) notFound();

  const currentPage = pageFrom(sp.page);
  const [result, settings] = await Promise.all([
    itemsApi
      .list({ category: [collection.name], pageNumber: currentPage - 1, pageSize: PAGE_SIZE })
      .catch(() => null),
    cachedStoreSettings().catch(() => null),
  ]);
  const items = result?.data ?? [];
  const totalCount = result?.metadata.totalCount ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const path = collectionPath(collection.name);
  const crumbs: Crumb[] = [
    { label: "Watches", href: "/" },
    { label: "Collections", href: "/collections" },
    { label: collection.name },
  ];

  return (
    <div className="mx-auto w-full max-w-[1440px] px-6 pt-12 pb-8 md:px-12 lg:px-20">
      <JsonLd
        data={[
          collectionJsonLd({
            name: `${collection.name} watches`,
            description: collectionDescription(collection.name, collection.itemCount),
            path,
            items,
          }),
          breadcrumbJsonLd(crumbs, path),
        ]}
      />
      <Breadcrumbs crumbs={crumbs} />
      <div className="mb-12 flex flex-wrap items-end justify-between gap-4">
        <div>
          <Eyebrow className="mb-3">Collection</Eyebrow>
          <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">{collection.name}</h1>
        </div>
        <Eyebrow className="tabular-nums">
          {totalCount} {totalCount === 1 ? "watch" : "watches"}
        </Eyebrow>
      </div>
      <GridTransition viewKey={String(currentPage)}>
        <CatalogGrid items={items} lowStockThreshold={settings?.lowStockThreshold ?? DEFAULT_LOW_STOCK_THRESHOLD} />
      </GridTransition>
      <div className="pt-16">
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          hrefForPage={(p) => (p <= 1 ? path : `${path}?page=${p}`)}
        />
      </div>
    </div>
  );
}
