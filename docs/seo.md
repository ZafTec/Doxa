# SEO

Everything search engines and link previews read, and where it comes from.

## Metadata

- `lib/seo/config.ts`: site name, URL (`resolveSiteUrl`, see `docs/custom-domain.md`),
  default description, keywords, locale.
- `lib/seo/metadata.ts`: `pageMetadata({ title, description, path, noindex, ownImage })`
  gives a page its title, description, canonical, Open Graph, Twitter card and robots
  tags in one call. Every storefront page uses it. `noindex` keeps links followed.
- Root layout: `metadataBase`, title template `%s | Doxa`, viewport theme colours for
  light and dark, application name, `lang="en"`.
- Admin: `app/admin/layout.tsx` sets `noindex, nofollow` for everything under `/admin`.

## What is indexed

| Indexed | Not indexed (noindex) |
| --- | --- |
| Home, collections, `/collections/<slug>`, `/watches/<id>`, about, contact, newsletter, FAQ, delivery, returns, privacy, terms | Checkout, order pages, track order, journal, retailers, service (placeholders), search results (`/?q=`), admin |

Filtered home URLs point their canonical at the page they duplicate: `/?category=Dress`
at `/collections/dress`, brand filters at `/`. Plain `/?page=2` keeps its own canonical.

## robots.txt and sitemap.xml

- `app/robots.ts` disallows `/admin`, `/api/`, `/checkout` and `/order/`.
- `app/sitemap.ts` lists the indexable pages above, every collection with watches and
  every product, regenerated hourly. Placeholder pages stay out until they have content.

## Structured data (JSON-LD)

Builders in `lib/seo/json-ld.ts`, rendered with `app/components/json-ld.tsx`:

- Home: `OnlineStore` (logo, city, contact once Store settings has it) and `WebSite`
  with a search action on `/?q=`.
- Product pages: `Product` with one `Offer` per colour (price in ETB, availability from
  stock), wrapped in an `AggregateOffer` when there are several, plus `BreadcrumbList`.
- Collection pages: `CollectionPage` with an `ItemList` of its watches, plus
  `BreadcrumbList`.

Test a live page with Google's Rich Results Test or the Schema.org validator.

## Share images

- `app/opengraph-image.tsx`: the site card (logo and tagline).
- `/watches/<id>` and `/collections/<slug>` have their own `opengraph-image.tsx`, drawn
  by `lib/seo/og-card.tsx`: logo, name, price or count, and the product photo. Photos
  must be PNG or JPEG for next/og; Unsplash photos are requested as JPEG, and any other
  format is left out rather than failing the card.
- Twitter/X falls back to the Open Graph image.

## Images

`next/image` optimizes product photos on hosts listed in `next.config.ts`
(`lib/util/image.ts` keeps the matching list). The first catalog row loads with
`priority`. Alt text names the brand and model.

## Icons and manifest

See `docs/brand.md` and `app/manifest.ts`.
