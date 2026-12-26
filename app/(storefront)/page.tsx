import type { Metadata } from "next";
import { Suspense } from "react";
import { CatalogSectionSkeleton } from "@/app/components/skeletons";
import { categoriesApi, itemsApi } from "@/lib/api";
import { HeroBand, HeroSkeleton } from "@/app/components/catalog/hero-band";
import { FilterBar, type ActiveFilter } from "@/app/components/catalog/filter-bar";
import { FilterControls } from "@/app/components/catalog/filter-controls";
import { CatalogGrid } from "@/app/components/catalog/catalog-grid";
import { GridTransition } from "@/app/components/catalog/grid-transition";
import { Pagination } from "@/app/components/catalog/pagination";
import { siteConfig } from "@/lib/seo/config";
import { pageMetadata } from "@/lib/seo/metadata";
import { collectionPath } from "@/lib/util/slug";
import { JsonLd } from "@/app/components/json-ld";
import { organizationJsonLd, websiteJsonLd } from "@/lib/seo/json-ld";
import { cachedStoreSettings } from "@/lib/server/catalog";
import { DEFAULT_LOW_STOCK_THRESHOLD } from "@/lib/util/stock";

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

const PAGE_SIZE = 9;

/**
 * Keywords grow with the catalog on their own - every brand/category an
 * admin adds becomes a search term here without touching this file again.
 * Filtered views canonicalize to the page they duplicate: a single category
 * to its collection page, brand filters to `/`. Search results are noindex
 * (thin, endless URL space); plain pages 2+ keep their own canonical.
 */
export async function generateMetadata({ searchParams }: { searchParams: SearchParams }): Promise<Metadata> {
  const sp = await searchParams;
  const [categoryRows, brandsResult] = await Promise.all([
    categoriesApi.list().catch(() => []),
    itemsApi.list({ pageSize: 100 }).catch(() => null),
  ]);

  const keywords = Array.from(
    new Set([
      ...siteConfig.baseKeywords,
      ...categoryRows.map((c) => c.name),
      ...uniqueBrands(brandsResult?.data ?? []),
    ]),
  );

  const page = Math.max(1, parseInt(asString(sp.page) ?? "1", 10) || 1);
  const category = asCsv(sp.category);
  const filtered = Boolean(asString(sp.q) || asCsv(sp.brand) || category);
  const path = category?.length === 1 ? collectionPath(category[0]) : !filtered && page > 1 ? `/?page=${page}` : "/";

  const meta = pageMetadata({
    title: page > 1 && !filtered ? `Watches, page ${page}` : "Watches with honest prices",
    description: siteConfig.description,
    path,
    keywords,
    noindex: Boolean(asString(sp.q)),
  });
  // The home page owns the plain brand title ("Doxa - Watches").
  return page > 1 || filtered ? meta : { ...meta, title: { absolute: siteConfig.defaultTitle } };
}

/**
 * The hero draws straight away; the catalog (filters, grid, pagination)
 * streams in behind a skeleton of the same shape. Filter and page changes
 * keep the current grid on screen until the new one is ready, so the grid
 * crossfade (GridTransition) still runs - the skeleton only shows on a
 * fresh visit.
 */
export default function HomePage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <>
      <Suspense fallback={<HeroSkeleton />}>
        <HeroBand />
      </Suspense>
      <Suspense fallback={<CatalogSectionSkeleton />}>
        <Catalog searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Catalog({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const currentPage = Math.max(1, parseInt(asString(sp.page) ?? "1", 10) || 1);
  const brand = asCsv(sp.brand);
  const category = asCsv(sp.category);
  const q = asString(sp.q)?.trim().slice(0, 100) || undefined;

  // Fetch catalog + categories in parallel; both feed UI controls.
  const [result, categoryRows, allBrandsResult, settings] = await Promise.all([
    itemsApi
      .list({
        brand,
        category,
        q,
        pageNumber: currentPage - 1,
        pageSize: PAGE_SIZE,
      })
      .catch(() => null),
    categoriesApi.list().catch(() => []),
    itemsApi.list({ pageSize: 100 }).catch(() => null),
    cachedStoreSettings().catch(() => null),
  ]);

  const items = result?.data ?? [];
  const totalCount = result?.metadata.totalCount ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  const brandOptions = uniqueBrands(allBrandsResult?.data ?? []).map((b) => ({
    value: b,
    label: b,
  }));
  const categoryOptions = (categoryRows ?? []).map((c) => ({
    value: c.name,
    label: c.name,
  }));

  const filters: ActiveFilter[] = [];
  if (q) {
    filters.push({ key: "q", label: `Search: ${q}`, removeHref: hrefWithout(sp, "q") });
  }
  if (brand?.length) {
    filters.push({
      key: "brand",
      label: `Brand: ${brand.join(", ")}`,
      removeHref: hrefWithout(sp, "brand"),
    });
  }
  if (category?.length) {
    filters.push({
      key: "category",
      label: `Category: ${category.join(", ")}`,
      removeHref: hrefWithout(sp, "category"),
    });
  }

  const resultLabel = result
    ? `${items.length} of ${totalCount} results`
    : "Catalog unavailable";

  return (
    <>
      {currentPage === 1 && !q && !brand && !category && (
        <JsonLd data={[organizationJsonLd(settings), websiteJsonLd()]} />
      )}
      <FilterControls brands={brandOptions} categories={categoryOptions} />
      <FilterBar filters={filters} resultLabel={resultLabel} />
      <section className="mx-auto w-full max-w-[1440px] px-6 py-16 md:px-12 lg:px-20">
        <h2 className="sr-only">All watches</h2>
        <GridTransition viewKey={[q ?? "", brand?.join(",") ?? "", category?.join(",") ?? "", currentPage].join("|")}>
          <CatalogGrid items={items} lowStockThreshold={settings?.lowStockThreshold ?? DEFAULT_LOW_STOCK_THRESHOLD} stockBands={settings ?? undefined} />
        </GridTransition>
      </section>
      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        hrefForPage={(p) => hrefWithPage(sp, p)}
      />
    </>
  );
}

function uniqueBrands(items: Array<{ brand: string }>): string[] {
  const set = new Set<string>();
  for (const i of items) set.add(i.brand);
  return [...set].sort();
}

function asString(v: string | string[] | undefined): string | undefined {
  if (Array.isArray(v)) return v[0];
  return v;
}

function asCsv(v: string | string[] | undefined): string[] | undefined {
  const s = asString(v);
  if (!s) return undefined;
  const list = s.split(",").map((p) => p.trim()).filter(Boolean);
  return list.length ? list : undefined;
}

function searchParamsToRecord(
  sp: Awaited<SearchParams>,
): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(sp)) {
    if (v === undefined) continue;
    out[k] = Array.isArray(v) ? v.join(",") : v;
  }
  return out;
}

function hrefWithout(sp: Awaited<SearchParams>, key: string): string {
  const params = new URLSearchParams(searchParamsToRecord(sp));
  params.delete(key);
  params.delete("page");
  const q = params.toString();
  return q ? `/?${q}` : "/";
}

function hrefWithPage(sp: Awaited<SearchParams>, page: number): string {
  const params = new URLSearchParams(searchParamsToRecord(sp));
  if (page <= 1) params.delete("page");
  else params.set("page", String(page));
  const q = params.toString();
  return q ? `/?${q}` : "/";
}
