# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Two audiences:

- **Shoppers** - casual/gift buyers across a broad price range, not watch collectors or
  specs-obsessed enthusiasts. They want to browse and buy confidently without needing
  expert knowledge. Guest-only in v1 (no customer accounts); cart lives in `localStorage`.
- **Admin staff** - manage the catalog (items, variants, categories), inventory, and
  product imagery, plus orders and customer messages, through the admin panel. Access is
  an allowlist (`AdminUser` rows) with email + password or Google sign-in, and two roles:
  `SUPER_ADMIN` (developers) and `EDITOR` (staff).

## Product Purpose

Doxa is a real, pre-launch ecommerce watch storefront (not a demo/portfolio project).
It sells watches first, with additional categories planned later. Success means a
casual or gift buyer can browse a small, understandable catalog and check out without
feeling like they need to be a watch expert first.

## Positioning

Price/value transparency: straightforward, honest pricing and specs, no upsell games.
Trust is the differentiator versus generic watch retailers, not curation depth or
collector-grade detail.

## Operating Context

- Single Next.js app deployed on Vercel: the storefront, the admin panel and the JSON
  API (route handlers over Prisma + PostgreSQL) ship together and own catalog, inventory,
  and, later, orders and payments.
- Product imagery is stored in an S3-compatible bucket (Cloudflare R2 suggested; the
  original MinIO bucket still works) and served through `next/image`.
- Real supplier(s) are already lined up as the inventory source; current catalog data in
  the database is still fixture/seed data pending backfill from that sourcing.
- Launch shipping is single-region: Ethiopia, primarily Addis Ababa, with broader
  regional support to be discussed later.

## Capabilities and Constraints

- Guest-only checkout in v1 - no customer login/accounts; cart state is
  client-side only.
- Admin access is allowlist-gated (email must already exist as an `AdminUser` row);
  no self-serve admin signup beyond the one-time first super admin setup.
- Money is handled as integer minor units end-to-end (`ItemVariant.price`,
  `CartLine.unitPrice`) - never floats.
- `Item` is a wrapper; `ItemVariant` is the actual product a shopper picks (color,
  stock, price, content, assets).
- Payment today: pay on delivery or bank transfer, switched on in Store settings. Open:
  an online payment provider is not yet chosen; returns, delivery, terms and privacy
  policies exist as drafts (7-day unworn returns, Addis Ababa delivery confirmed by phone)
  editable in Admin > Policies and labelled Draft until published; regional shipping
  beyond Addis Ababa not scoped; no custom domain yet (see docs/custom-domain.md).

## Brand Commitments

"Doxa" is the committed product name and identity, not a placeholder - preserve it as
a binding brand fact in future work.

## Evidence on Hand

Real supplier(s) are lined up for inventory sourcing, but no supplier details, real
SKU data, testimonials, case studies, or press exist yet in this project. Current
catalog content in the database is fixture/seed data. Do not fabricate supplier
names, pricing, reviews, or press mentions - treat their absence as real until the
user provides them.

## Product Principles

1. Trust through transparency - honest pricing and clear specs, no upsell dark
   patterns.
2. Low-friction browsing for non-expert buyers - optimize for a casual/gift shopper,
   not a collector doing deep comparison.
3. Guest-first commerce - no account-creation friction; add customer auth only when a
   real need emerges.
4. Backend owns commerce truth - catalog, inventory, orders, and payments live in the
   API; the storefront stays a thin, fast presentation layer.
5. Real inventory over placeholder - supplier-sourced catalog data should replace
   fixture/seed data as sourcing solidifies.
