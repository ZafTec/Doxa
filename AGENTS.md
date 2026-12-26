<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes - APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

---

# Doxa - Architecture & Conventions

This file is the canonical memory for the app. Backend contract rules live in
`docs/backend-conventions.md`. Update it whenever a decision below changes.

## Product

Ecommerce storefront. Watches first, additional categories later. One Next.js app owns everything: the storefront, the admin panel, and the JSON API (`app/api/*` route handlers over `lib/server/*`). It deploys to Vercel as a single project. Cart UX stays client-side.

## Stack

| Concern        | Choice                                    |
| -------------- | ----------------------------------------- |
| Framework      | Next.js 16 (App Router), React 19         |
| Package mgr    | **bun** - always prefer `bun add`, `bunx` |
| Styling        | Tailwind v4 (`@tailwindcss/postcss`)      |
| State (client) | Zustand                                   |
| Forms          | react-hook-form + zod (`@hookform/resolvers/zod`) |
| HTTP (client)  | axios                                     |
| HTTP (server)  | native `fetch` (Next-extended)            |
| Database       | PostgreSQL + Prisma 7 (`@prisma/adapter-pg`) |
| Images         | `next/image` + S3-compatible bucket (R2/MinIO) |

## Data fetching - read this before writing any fetch code

**Default to Server Components for reads.** Catalog/category/PDP data is read on the server through `lib/api/endpoints/items.ts` / `categories.ts`, which call `lib/server/*` straight against the database. There is no HTTP hop from a server component to our own API.

- Cached reads live in `lib/server/catalog.ts` (`unstable_cache` with tags `items`, `item:<id>`, `categories`). Pass `{ revalidate: 0 }` to `itemsApi`/`categoriesApi` to bypass the cache (admin screens do).
- Every admin write route calls `invalidateItems()` / `invalidateCategories()` so the storefront shows the change on the next request.
- Client mutations & authenticated reads-from-client: `lib/api/client.ts` (axios, `baseURL: "/api"`, same origin, so the session cookie rides along).
- Route handlers wrap their body in `handler()` from `lib/server/http.ts`: throw `ApiError` (or the `badRequest`/`forbidden`/... helpers) and Zod errors, and they come back as `{ statusCode, message, error }` JSON.
- Pages that read the DB with no request-time input need `export const dynamic = "force-dynamic"` or a cache wrapper, or the build tries to prerender them (the admin layout already forces dynamic).

## Auth

The storefront itself is still guest-only in v1: no customer login, no `useSessionStore`. Cart lives entirely in `localStorage`.

## Orders, settings and demo data

- Guest checkout: `app/(storefront)/checkout` -> `POST /api/order`. `lib/server/order/service.ts`
  re-prices from the DB (`pricing.ts`), takes stock with a conditional `updateMany` inside
  one transaction, and snapshots lines into `OrderItem`. Never trust client prices.
- Guests reach their order through `/order/<number>?t=<accessToken>` or `/track-order`
  (number + phone, rate limited; numbers are normalized by `lib/util/order-number.ts`, so
  "dx hgv7f5" works). Order statuses follow `ORDER_TRANSITIONS`; cancelling restocks.
- The order number is the shopper's key to their order: show it big, monospace and
  copyable (`app/components/order-number.tsx`) wherever an order is shown to them.
- `OrderEvent` is the order history. `customerVisible` events (placed, status changes,
  payment, delivery window, messages to the customer) form the customer timeline; notes
  and stock events stay internal. Write every order change through `updateOrder`.
- Order notifications live in `lib/server/notify` (see `docs/notifications.md`): call
  `notifyOrder()` inside `after()`. Nothing is sent until providers are set by env; every
  message is written to `NotificationLog`.
- Payment methods (`lib/content/commerce.ts`): `CASH_ON_DELIVERY`, `BANK_TRANSFER`. Add an
  online provider as a new enum value plus a branch in `createOrder`.
- `StoreSettings` (single row, id 1) holds delivery fee, payment toggles, bank transfer
  instructions, contact and the low stock threshold. Storefront copy about delivery, payment and
  returns must come from it (`lib/util/store-copy.ts`), never hard-coded promises.
- Demo catalog: `lib/server/demo/catalog.ts`, items flagged `Item.isDemo` and labelled in
  the UI. See `docs/demo-data.md`.

## Stock

- `ItemVariant.stockQuantity` is the only stock count. Every change goes through a
  conditional update and writes a `StockMovement` row in the same transaction
  (`lib/server/inventory/service.ts`, `recordStockMovement`): orders (`ORDER`),
  cancellations (`ORDER_CANCELLED`), the Inventory page (`ADJUSTMENT`) and the variant
  edit form (`EDIT`). Don't change stock anywhere else without logging it.
- `StoreSettings.lowStockThreshold` (default 3) drives "Only N left" on the storefront,
  the Low filter on `/admin/inventory` and the dashboard list. Shopper labels come from
  `lib/util/stock.ts`; the exact count is only shown when it's low.
- The bag caps quantities at the stock seen when the line was added (`maxQuantity`);
  the server still re-checks at checkout.

## Policies and domain

- Returns, delivery, terms and privacy text is a `PolicyPage` row per slug, edited by
  super admins at `/admin/policies`. With no row, the built-in draft in
  `lib/content/policies.ts` shows. Drafts are labelled on the page. Bodies are a small
  Markdown subset parsed by `lib/util/policy-text.ts` into data, never raw HTML.
- The public URL comes from `resolveSiteUrl` in `lib/seo/config.ts`. Don't hard-code a
  domain anywhere; see `docs/custom-domain.md`.
- Every storefront page gets its metadata from `pageMetadata()` in `lib/seo/metadata.ts`
  (title, description, canonical, OG, Twitter, robots). New private or placeholder pages
  pass `noindex: true`. Structured data comes from `lib/seo/json-ld.ts`. Collections live
  at `/collections/<slug>` (slug derived from the category name, `lib/util/slug.ts`).
  See `docs/seo.md`.

## Contact, newsletter and dashboard

- Contact form: `POST /api/contact` -> `ContactMessage` (status `NEW` / `READ` /
  `REPLIED` / `ARCHIVED`). Opening a message in `/admin/messages/<id>` marks it read;
  replies go out from the admin's own mail app (mailto) and get marked replied.
- Public forms (contact, newsletter sign-up, unsubscribe by email) have a honeypot
  (`website`) and a per-IP limit kept in Postgres (`lib/server/rate-limit.ts`,
  `RateLimitHit`, IPs stored only as salted hashes). Add new public forms to `RATE_LIMITS`.
- Newsletter: `NewsletterSubscriber` keeps status, source, the exact consent wording and
  when. Wording lives in `lib/content/newsletter.ts`; opt-in boxes are never pre-ticked.
  Sign-ups go through `signUpForNewsletter` (`lib/server/newsletter/signup.ts`): double
  opt-in (PENDING until the emailed link) when an email provider is configured, otherwise
  single opt-in. Unsubscribe: `/newsletter/unsubscribe?token=` (unsubscribes on open, in the
  browser so link scanners don't) and RFC 8058 one-click `POST
  /api/newsletter/unsubscribe?token=`. Only email `SUBSCRIBED` rows, and always add
  `unsubscribeHeaders()` plus a visible unsubscribe link.
- Email: `lib/server/mail` picks a provider from env (Resend over HTTP when
  `RESEND_API_KEY` and `MAIL_FROM` are set, otherwise log-only). `sendMail` never throws.
  See `docs/email.md`.
- Admin overview (`/admin`): `lib/server/dashboard/service.ts`, ranges and Addis Ababa
  time buckets in `range.ts`. Sales = orders not cancelled. Charts are one series each
  (`app/admin/components/charts/bar-chart.tsx`): never a second y-axis.

**Admin auth exists** (`app/admin/`), separate from the storefront: email + password
(`/api/auth/login`, scrypt hashes in `lib/server/auth/password.ts`, 5 failures lock for 15
minutes) and optional Google OAuth. Admins are an allowlist - both only succeed for an
existing `AdminUser` row (added via `/admin/users/new`, SUPER_ADMIN only, with an optional
starting password). The first super admin is created at `/admin/setup` with the
`SETUP_TOKEN` env var; that closes once any SUPER_ADMIN exists. Session is a single
httpOnly HS256 JWT cookie (`access_token`, ~7 days); there's no refresh-token flow -
`lib/server/auth/session.ts` re-reads the `AdminUser` row on every request instead, so
revoking access or changing a role takes effect on the admin's next request, and tokens
issued before `passwordChangedAt` are rejected. Never return `passwordHash`: API responses
go through `toAdminUserDto`.

- `app/admin/login` - "Continue with Google" is the primary action when Google is configured (a plain link to `/api/auth/google`: full navigation, not axios - OAuth
  needs a real browser redirect chain); email/password sits behind a "Sign in with email and password instead" toggle (`?method=password` opens it,
  and it shows straight away when Google isn't configured). That route sets a short-lived `oauth_state` cookie
  the callback checks.
- `app/admin/(protected)/layout.tsx` - the auth gate (`authApi.me()`); redirects to
  `/admin/login` when signed out. Must stay a sibling of (not a parent of)
  `app/admin/login` or the redirect loops.
- `proxy.ts` (Next 16's renamed middleware) - cheap defense-in-depth only (redirects when
  the `access_token` cookie is absent); it does not verify the JWT.
- Route handlers guard themselves with `requireEditor()` / `requireSuperAdmin()` from
  `lib/server/auth/session.ts`. Server-side admin reads (`auth.ts`, `admin-users.ts`,
  `assets-admin.ts`) do the same check before touching the DB. They're `server-only` and
  NOT in the shared `lib/api` barrel. Mutations from the browser: `*-client.ts` siblings
  using `lib/api/client.ts`.

## Activity log and who sees what

- Every admin write route and sign-in calls `recordAudit()` (`lib/server/audit/service.ts`)
  after the change. Add it to any new write route. The log is at `/admin/activity`.
- Visibility cascades: a `SUPER_ADMIN` sees everything; everyone below never sees super
  admins. That covers log entries (`auditVisibility`), the Team list (`listAdminUsers`) and
  the "who" on order history, stock history and messages (`lib/server/audit/reads.ts`).
  Read those through `reads.ts`, not the services, in anything an admin sees.

## Catalog data model (web view)

Backend models are `Item`, `ItemVariant`, `Category` (see `prisma/schema.prisma`). **`Item` is a wrapper; `ItemVariant` is the product the shopper picks** (color, stock, price, content, and assets). The web mirrors the backend's explicit response DTOs in `lib/api/endpoints/types.ts`.

- `GET /item` returns `ItemListItem[]` in a pagination envelope, including category, price-ordered variants, and each variant's asset URL objects.
- `GET /item/:id` returns `ItemDetails`. Variant-specific `name`, `description`, `price`, stock, and `assets` stay on each `ItemDetailsVariant`; never flatten the first variant onto the parent item.
- The PDP keeps the selected variant in `ProductDetails`, then drives the gallery, purchase panel, specs, and cart snapshot from that one selection.
- **`pageNumber` is 0-indexed** in `Paginated<T>.metadata`. URL params on web should map 1-indexed `?page=2` → backend `pageNumber=1`.
- **Money is `Int` (minor units)** on `ItemVariant.price`. Web preserves this all the way through to `CartLine.unitPrice`. Never use floats.

## State management (Zustand)

Located in `lib/store/`.

| Store          | Purpose                       | Persisted? |
| -------------- | ----------------------------- | ---------- |
| `useCartStore` | Cart lines, totals, mutations | `localStorage` (`doxa.cart`) - `lines` only |
| `useUiStore`   | Theme, sidebar/drawer state   | `localStorage` (`doxa.ui`) - **only `theme`**; `sidebarOpen` is transient |

Conventions:

- `CartLine` is a **snapshot** of a variant at add-to-cart time (brand/description/color/unitPrice). Catalog edits do not retroactively mutate the cart.
- Money is **minor units (integers)** on `CartLine.unitPrice`.
- Persisted stores use `partialize` to avoid serializing methods.
- Persisted keys are namespaced under `doxa.<feature>`.

## Forms & validation

- `useZodForm(schema, options?)` in `lib/validation/use-zod-form.ts` - generic wrapper around `useForm` that wires `zodResolver` and defaults `mode: 'onTouched'`.
- Shared schemas live in `lib/validation/schemas.ts`. Login/signup are gone (no auth in v1); address/checkout/payment schemas land when those flows do.
- Zod v4 is in use - `ZodType<Output, Input>` ordering matters for resolver typing; do not change `useZodForm`'s generics without re-typechecking.
- Errors look the same on every form, via `app/components/ui/form-feedback.tsx`: `Field` (label + one control + red inline error; it sets
  `aria-invalid`/`aria-describedby` on the control, and `inputClassName` turns an invalid control's border red), `FieldError` (inline red
  message, `alert` for row actions with no field), `FormAlert` (red box for a failed submit; takes focus) and `focusFirstInvalid(form)` after
  a failed client-side check (react-hook-form forms already focus the first error). Admin `FormField`/`FormError` wrap these.
- Forms use `noValidate` and show their own errors; don't rely on browser validation bubbles or on disabling the submit button for empty fields.

## Design language

Doxa reads as **precision-machined, monochrome, editorial** - zero border-radius on
every structural surface, borders (never shadows) for containment, and wide-tracked
uppercase micro-labels for anything secondary. This is the whole language; extend it,
don't add to it. Reusable primitives for it live in `app/components/ui/`.

**All design tokens live in `app/globals.css`** - never inline hex values in components,
never use `bg-[var(--background)]` arbitrary syntax.

- Tokens are declared as CSS vars on `:root` (light) and `.dark` (dark mode), then
  exposed to Tailwind via `@theme inline`. Semantic tokens: `background`, `foreground`,
  `muted`, `muted-foreground`, `border`, `accent`, `accent-foreground`. Use them through
  Tailwind utilities: `bg-background`, `text-foreground`, `border-border`, `bg-muted`,
  `text-muted-foreground`, `bg-accent text-accent-foreground`.
- Manual dark mode is wired via `@custom-variant dark (&:where(.dark, .dark *))`. The
  `dark` class on `<html>` is toggled by (a) an inline `<head>` script that runs
  pre-paint to avoid FOUC, and (b) `ThemeEffect` which reaffirms after hydration and
  subscribes to `prefers-color-scheme` when `theme === "system"`.
- **One semantic color: danger red, for errors only.** Tokens `danger` / `danger-muted`
  (AA contrast in both themes). It marks things that need fixing: invalid fields, form
  error messages, a failed action (decided Dec 2026: errors must read as errors at a
  glance). Use it only through `form-feedback.tsx`; there is still no green/amber, and
  destructive buttons stay monochrome. The one other use of colour is stock counts (decided
  Dec 2026): red, `stock-orange` and `stock-yellow` through `stockToneClass()` in
  `lib/util/stock.ts`, limits set in Store settings, always next to the number or words. Everything else is signaled through weight,
  underline, opacity and fill, never hue: disabled is
  `opacity-40 cursor-not-allowed`; a selected/active state is `border-accent` (plus
  `bg-accent text-accent-foreground` when it must read as "on"). If a future page
  genuinely needs a severity color (e.g. a live inventory alert), raise it as a design
  decision first rather than reaching for another hue.
- **Typography:** primary is **Mona Sans** loaded via `next/font/google` (`Mona_Sans`)
  and exposed as `--font-sans`. Mono is **Geist Mono** as `--font-mono`. The Tailwind
  `--font-sans` / `--font-mono` chains add a professional system-UI fallback
  (`ui-sans-serif, system-ui, -apple-system, "Segoe UI", Helvetica, Arial, sans-serif`
  and `ui-monospace, SFMono-Regular, Menlo, "Courier New", monospace`) so text stays
  sharp before the webfont arrives and on rendering failures.
  - Headlines: `font-semibold`, tight/negative tracking (`tracking-tight` or
    `tracking-[-0.02em]`), tight leading. Sizes run from `text-2xl` (admin page titles)
    up to the hero's `text-[56px]`.
  - Body: `text-sm` or `text-base`, `text-muted-foreground` for secondary copy,
    `leading-[1.55]` for anything longer than a line.
  - Eyebrow/micro-label (brand kickers, section labels, stock/status text, table
    headers): always `text-[11px] font-medium uppercase tracking-[0.08em]
    text-muted-foreground` - use the `<Eyebrow>` primitive rather than retyping this.
  - Numerals (price, quantity, counts) always get `tabular-nums`.
- **Radius:** flat by default. Buttons, inputs, cards, chips, panels: **no radius at
  all**. The only rounded things are icon-only affordances (`IconButton`, Tailwind's
  default `rounded`, ~4px) and circular swatches/avatars (`rounded-full`). If something
  new wants a radius beyond those two cases, it's off-language.
- **Containment:** a 1px `border-border` is the only way to box something in. There are
  no shadows anywhere in the system - don't add `shadow-*` utilities.
- **Motion:** `transition-colors` for hover states that only change color/background;
  `transition` (or `transition-opacity`) where a primary button's hover fades opacity.
  Durations: default (150ms) for hover/focus feedback, `duration-500` for large-surface
  moments (the product-card image zoom on hover is the reference).
- **Focus:** handled once, globally, in `globals.css` - a `:focus-visible { outline: 2px
  solid var(--accent); outline-offset: 2px }` base rule. Don't add per-component focus
  styles; if the default outline looks wrong somewhere, fix the base rule, not the
  component.
- **Buttons have two registers**, both real, don't blend them:
  1. *Prominent CTA* - normal-case, `text-sm font-medium` (hero CTA, "Add to bag").
     Use `<Button>` / `buttonVariants()` from `ui/button.tsx` (variants
     `primary`/`secondary`/`ghost`, sizes `sm`/`md`/`lg` = `h-9`/`h-12`/`h-14`).
  2. *Compact action* - `text-xs font-medium uppercase tracking-[0.08em]` (admin
     toolbar actions like "New item", row actions like "Remove"). This is typographic,
     not a button component - it's the same treatment as `<Eyebrow>` on an interactive
     element; don't force it through `<Button>`, which is normal-case only.
- **Hover and cursor:** every button, link, clickable chip, row or card gets a hover
  change and the hand cursor; disabled ones show `not-allowed` (base rules in
  `globals.css`). Inline links use `textLinkClassName`, compact action links
  `actionLinkClassName` (`ui/text-link.ts`). Don't ship an interactive element without
  a hover.
- **Loading:** no page sits empty while it loads. Use `Skeleton`/`SkeletonText` inside a
  `LoadingRegion` (`ui/skeleton.tsx`) shaped like the real content. Admin routes each
  have a `loading.tsx` (shapes in `app/admin/components/skeletons.tsx`); storefront
  catalog pages stream behind in-page `Suspense` (`app/components/skeletons.tsx`). The
  product page has none (it would break the image morph). New admin routes add a
  `loading.tsx`.
- **Side nav:** the admin header and side nav stay put (sticky, full viewport height);
  only the main column scrolls. Below md the nav is a drawer. Drawers lock the page
  behind them (`useScrollLock`).
- **Primitives** (`app/components/ui/`): `Button`/`buttonVariants`, `IconButton`,
  `Input`/`Textarea`/`Select` (+ `inputClassName`/`inputClassNameCompact`),
  `Badge`/`badgeVariants` (the active-filter chip pattern - `subtle`/`outline`/`solid`),
  `Card` (a bordered panel, no shadow), `Eyebrow`/`eyebrowClassName`. Reach for these
  before writing a new inline class string; if a pattern repeats a third time outside
  `ui/`, promote it into one instead.
- To add a new token: declare it on `:root` and `.dark`, expose it under `@theme inline`
  (e.g. `--color-success: var(--success)`), then use `bg-success` etc. in components -
  but see "No semantic color" above before adding a hue.

## Images & CDN

- Product images live in Vercel Blob on Vercel (`lib/server/asset/blob-storage.ts`, picked
  when `BLOB_READ_WRITE_TOKEN` is set) or an S3-compatible bucket (`storage.ts`, AWS SDK v3).
  The presign route returns `provider: "vercel-blob"` with a scoped client token, or
  `provider: "s3"` with a presigned PUT URL; `uploadAssetFile` handles both, then
  `/api/asset/uploads/complete` records the upload.
- `next.config.ts` allows the host of `ASSET_PUBLIC_BASE_URL` for `next/image` and exposes
  it as `NEXT_PUBLIC_ASSET_HOST` for the admin asset manager. `storage.zaftech.co` stays
  allowed so images uploaded to the old MinIO bucket keep rendering.
- Legacy Cloudinary/Google-hosted placeholder patterns remain in `next.config.ts` for
  pre-migration seed data (`Asset.key === null`); drop them once all rows are backfilled.
- Always use `next/image` for product imagery - never raw `<img>`, except for the throwaway
  URL-import confirmation preview in the admin asset manager (an arbitrary external host
  that `next/image` can't optimize).
- URL imports go through the SSRF guard in `lib/server/asset/url-guard.ts`; see
  `SECURITY-FINDINGS.md` before touching it.

## Project layout

```
proxy.ts                       Admin route cookie-presence check (see Auth section)
prisma/                        schema.prisma, migrations/, seed.ts (client generates into prisma/generated/)
app/
  (storefront)/                Guest-only storefront, wrapped in SiteHeader/Sidebar/Cart/Footer
  admin/                       Admin panel - no storefront chrome
    login/                      Public: Google sign-in link
    (protected)/                Auth-gated via layout.tsx; force-dynamic
  api/                         JSON API route handlers (item, category, asset, admin-user, auth, order, settings, demo, contact)
  components/                  Shared UI (ui/ primitives, catalog/, pdp/, header, footer, cart)
lib/
  server/                      Server-only logic, framework-light so it unit-tests under bun
    db.ts                       Lazy Prisma client singleton (pooled DATABASE_URL)
    http.ts, errors.ts          handler() wrapper, ApiError helpers, body/query parsing
    catalog.ts                  Cached catalog reads + tag invalidation
    auth/                       Google OAuth, JWT (jose), session guards
    item/, category/, admin-user/, asset/   Zod schemas, DTO mappers, services (+ *.test.ts)
  api/
    client.ts                   axios instance for browser mutations (baseURL /api)
    endpoints/
      types.ts                  Wire contracts shared by server and client
      items.ts, categories.ts   Server-side catalog reads (server-only)
      auth.ts, admin-users.ts, assets-admin.ts   Admin reads, server-only, session-checked
      *-client.ts               Browser mutations used by admin forms
  upload/                      File-upload state machine (presign -> PUT -> complete)
  store/                       Zustand stores (cart, ui)
  validation/                  useZodForm + shared zod schemas + admin-schemas.ts
```

## Commit & workflow conventions

- One-line, imperative commit subjects. No co-author trailers requested by the repo owner.
- Commit per logical step rather than batching unrelated changes.
- Run `bun run typecheck`, `bun run lint` and `bun run test` before committing; the dev server is usually already running in another terminal - do not start a new one.

## Open questions / TODO

**Server-side:**

- Decide whether the parent `Item` needs its own customer-facing title or whether variant names remain canonical.
- Pick an online payment provider (Chapa, Telebirr, ...) and the returns policy (then fill it in Store settings).
- Rate-limit public POSTs (`/api/order`, `/api/order/track`, `/api/contact`) at the edge if abuse shows up.
- Backfill legacy seed `Asset` rows (`key === null`) into object storage, or accept they stay externally hosted indefinitely.

**Client-side:**

- Decide whether to adopt TanStack Query for client mutations later; current default is RSC reads + axios point mutations.
