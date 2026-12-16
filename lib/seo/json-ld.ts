import type { ItemDetails, ItemListItem } from "@/lib/api/endpoints/types";
import { DEFAULT_CURRENCY } from "@/lib/util/money";
import { absoluteUrl, siteConfig } from "./config";

/**
 * schema.org builders. Plain data in, plain objects out, so they're easy to
 * test and the pages only decide *which* blocks to render. Everything here
 * describes what the store really shows: prices and availability come from
 * the variants, contact details only appear once Store settings has them.
 */

type Json = Record<string, unknown>;

const SCHEMA = "https://schema.org";
const orgId = () => absoluteUrl("/#organization");
const siteId = () => absoluteUrl("/#website");

export type StoreContact = { contactEmail?: string | null; contactPhone?: string | null };

export function organizationJsonLd(contact?: StoreContact | null): Json {
  const email = contact?.contactEmail?.trim();
  const phone = contact?.contactPhone?.trim();
  return {
    "@context": SCHEMA,
    "@type": "OnlineStore",
    "@id": orgId(),
    name: siteConfig.name,
    url: absoluteUrl("/"),
    logo: absoluteUrl(siteConfig.logoPath),
    image: absoluteUrl(siteConfig.ogImagePath),
    description: siteConfig.description,
    address: { "@type": "PostalAddress", addressLocality: siteConfig.city, addressCountry: siteConfig.countryCode },
    ...(email || phone
      ? {
          contactPoint: {
            "@type": "ContactPoint",
            contactType: "customer service",
            areaServed: siteConfig.countryCode,
            ...(email ? { email } : {}),
            ...(phone ? { telephone: phone } : {}),
          },
        }
      : {}),
  };
}

export function websiteJsonLd(): Json {
  return {
    "@context": SCHEMA,
    "@type": "WebSite",
    "@id": siteId(),
    name: siteConfig.name,
    url: absoluteUrl("/"),
    inLanguage: "en",
    publisher: { "@id": orgId() },
    potentialAction: {
      "@type": "SearchAction",
      target: { "@type": "EntryPoint", urlTemplate: `${absoluteUrl("/")}?q={search_term_string}` },
      "query-input": "required name=search_term_string",
    },
  };
}

export type Crumb = { label: string; href?: string };

/** BreadcrumbList. The last crumb (the current page) gets the page's own URL. */
export function breadcrumbJsonLd(crumbs: Crumb[], currentPath: string): Json {
  return {
    "@context": SCHEMA,
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((crumb, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: crumb.label,
      item: absoluteUrl(i === crumbs.length - 1 ? currentPath : (crumb.href ?? currentPath)),
    })),
  };
}

const price = (minor: number) => (minor / 100).toFixed(2);
const availability = (stock: number) => `${SCHEMA}/${stock > 0 ? "InStock" : "OutOfStock"}`;

/**
 * Product with one Offer per variant (colour), wrapped in an AggregateOffer
 * when there's more than one, so search results can show the price range.
 */
export function productJsonLd(details: ItemDetails, path: string): Json | null {
  const variants = details.variants;
  if (variants.length === 0) return null;
  const url = absoluteUrl(path);
  const first = variants.find((v) => v.stockQuantity > 0) ?? variants[0];
  const images = Array.from(new Set(variants.flatMap((v) => v.assets)));

  const offers = variants.map((v) => ({
    "@type": "Offer",
    url,
    sku: v.id,
    name: v.name.toLowerCase().includes(v.color.toLowerCase()) ? `${details.brand} ${v.name}` : `${details.brand} ${v.name} (${v.color})`,
    priceCurrency: DEFAULT_CURRENCY,
    price: price(v.price),
    availability: availability(v.stockQuantity),
    itemCondition: `${SCHEMA}/NewCondition`,
    seller: { "@id": orgId() },
  }));

  const prices = variants.map((v) => v.price);

  return {
    "@context": SCHEMA,
    "@type": "Product",
    "@id": `${url}#product`,
    name: `${details.brand} ${first.name}`,
    description: first.description || details.description,
    url,
    image: images.length > 0 ? images : [absoluteUrl(siteConfig.ogImagePath)],
    sku: first.id,
    brand: { "@type": "Brand", name: details.brand },
    category: details.category.name,
    ...(variants.length > 1 ? { color: variants.map((v) => v.color).join(", ") } : { color: first.color }),
    offers:
      offers.length === 1
        ? offers[0]
        : {
            "@type": "AggregateOffer",
            priceCurrency: DEFAULT_CURRENCY,
            lowPrice: price(Math.min(...prices)),
            highPrice: price(Math.max(...prices)),
            offerCount: offers.length,
            availability: availability(variants.reduce((sum, v) => sum + v.stockQuantity, 0)),
            offers,
          },
  };
}

/** A collection page and the watches listed on it, in page order. */
export function collectionJsonLd(opts: {
  name: string;
  description: string;
  path: string;
  items: Pick<ItemListItem, "id" | "brand" | "description" | "itemVariants">[];
}): Json {
  const url = absoluteUrl(opts.path);
  return {
    "@context": SCHEMA,
    "@type": "CollectionPage",
    "@id": url,
    name: opts.name,
    description: opts.description,
    url,
    isPartOf: { "@id": siteId() },
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: opts.items.length,
      itemListElement: opts.items.map((item, i) => ({
        "@type": "ListItem",
        position: i + 1,
        url: absoluteUrl(`/watches/${item.id}`),
        name: `${item.brand} ${item.itemVariants[0]?.name ?? item.description}`,
      })),
    },
  };
}

/**
 * Serialises for a <script type="application/ld+json">. `<` is escaped so
 * admin-entered text can never close the script tag.
 */
export function serializeJsonLd(data: Json | Json[]): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
