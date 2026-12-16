# Doxa

Doxa is a watch storefront with an admin panel, built as a single Next.js app
(App Router). The storefront, the admin panel and the JSON API (`app/api/*`
route handlers) all deploy together, on Vercel or as one Docker image.

**Live:** [doxa-pi.vercel.app](https://doxa-pi.vercel.app) · admin at
[doxa-pi.vercel.app/admin](https://doxa-pi.vercel.app/admin)

What a shopper can do: browse and search the catalog, pick a variant, check out
as a guest (pay on delivery or by bank transfer, delivery in Addis Ababa),
follow the order from a private link or by number and phone, and send a
message or join the newsletter. What staff can do: manage orders, the catalog,
categories, images, messages and (super admins) store settings, demo data and
admin accounts.

| Piece          | Where                                   |
| -------------- | --------------------------------------- |
| Storefront     | `app/(storefront)`                      |
| Admin panel    | `app/admin` (email + password or Google, allowlist) |
| API            | `app/api` route handlers                |
| Server logic   | `lib/server` (Prisma, auth, storage)    |
| Database       | PostgreSQL via Prisma (`prisma/`)       |
| Product images | Any S3-compatible bucket (Cloudflare R2, MinIO, AWS S3) |

## Local setup

1. Copy `.env.example` to `.env` and fill it in.
2. Make sure PostgreSQL is running and matches `DATABASE_URL`.
3. Install, prepare the database and start the app:

```bash
bun install
bun run db:setup
bun run dev
```

The app runs on `http://localhost:3000`. The seed loads the demo catalog
(see [Demo data](#demo-data)); it only replaces demo items, never real ones.
Then open `/admin/setup` with `SETUP_TOKEN` from your `.env` to create your
super admin.

### Commands

```bash
bun run dev                # Start the app in development mode
bun run build              # Production build
bun run start              # Serve the production build
bun run typecheck          # Generate route types and run tsc
bun run lint               # ESLint
bun run lint:fix           # Apply lint fixes
bun run test               # Unit tests (bun test)
bun run db:generate        # Generate the Prisma client (also runs on install)
bun run db:migrate         # Create and apply a development migration
bun run db:migrate:deploy  # Apply committed migrations
bun run db:seed            # Load (or reload) the demo catalog
bun run db:setup           # Apply migrations and load the demo catalog
bun run db:studio          # Open Prisma Studio
```

## API

The admin forms call these routes with the session cookie. Public routes need
no auth; the rest need an admin session (`EDITOR` or `SUPER_ADMIN`, or
`SUPER_ADMIN` only where marked).

| Method | Route                              | Access        |
| ------ | ---------------------------------- | ------------- |
| GET    | `/api/item` (`?q=` searches)       | public        |
| GET    | `/api/item/:id`                    | public        |
| PATCH, DELETE | `/api/item/:id`             | admin         |
| POST   | `/api/item/create`                 | admin         |
| POST   | `/api/item/createItemVariant`      | admin         |
| PATCH, DELETE | `/api/item/variant/:id`     | admin         |
| GET    | `/api/category`                    | public        |
| POST   | `/api/category/create`             | admin         |
| PATCH, DELETE | `/api/category/:id` (delete only when empty) | admin |
| POST   | `/api/order/quote`                 | public        |
| POST   | `/api/order`                       | public        |
| POST   | `/api/order/track`                 | public        |
| GET, PATCH | `/api/admin/order/:id`         | admin         |
| POST   | `/api/contact`, `/api/newsletter`  | public        |
| PATCH  | `/api/admin/message/:id`           | admin         |
| GET, PUT | `/api/settings`                  | super admin   |
| POST, DELETE | `/api/demo`                  | super admin   |
| GET    | `/api/asset/:itemVariantId`        | public        |
| GET    | `/api/asset/by-variant/:id`        | admin         |
| POST   | `/api/asset/uploads/presign`       | admin         |
| POST   | `/api/asset/uploads/complete`      | admin         |
| POST   | `/api/asset/uploads/from-url`      | admin         |
| DELETE | `/api/asset/:assetId`              | admin         |
| GET    | `/api/admin-user`                  | super admin   |
| POST   | `/api/admin-user/create`           | super admin   |
| PATCH  | `/api/admin-user/:id`              | super admin   |
| DELETE | `/api/admin-user/:id`              | super admin   |
| PUT    | `/api/admin-user/:id/password`     | super admin   |
| POST   | `/api/auth/login`                  | email + password sign-in |
| POST   | `/api/auth/password`               | admin (own password) |
| POST   | `/api/auth/setup`                  | first super admin, needs `SETUP_TOKEN` |
| GET    | `/api/auth/google`                 | starts sign-in |
| GET    | `/api/auth/google/callback`        | Google redirect |
| GET    | `/api/auth/me`                     | admin         |
| POST   | `/api/auth/logout`                 | admin         |
| POST   | `/api/contact`                     | public, rate limited |
| POST   | `/api/newsletter`                  | public, rate limited |
| GET    | `/api/newsletter/confirm?token=`   | double opt-in link |
| POST   | `/api/newsletter/unsubscribe`      | public (`?token=` one-click, or `{ email }`) |
| PATCH  | `/api/admin/message/:id`           | admin (status) |
| GET    | `/api/admin/subscribers/export`    | super admin (CSV) |
| DELETE | `/api/admin/subscribers/:id`       | super admin   |

Server components don't call this API over HTTP; they read through
`lib/api/endpoints/*`, which goes straight to the database with Next's data
cache. Admin writes invalidate the cached catalog right away.

## Deploying to Vercel

1. Import the repo as a Vercel project. `vercel.json` already sets the
   install and build commands; no root directory change is needed.
2. Add a Postgres database. Neon's free plan from the Vercel Marketplace
   works: it sets `DATABASE_URL` (pooled, used at runtime) and
   `DATABASE_URL_UNPOOLED` (direct, used for migrations).
3. Set the remaining environment variables from `.env.example`:
   `NEXT_PUBLIC_SITE_URL`, `JWT_SECRET`, `SETUP_TOKEN`,
   `BOOTSTRAP_ADMIN_EMAIL` (kept as a protected super admin on every build),
   and optionally
   `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` and the `S3_*` and
   `ASSET_PUBLIC_BASE_URL` storage settings.
4. For Google sign-in, add `https://<your-domain>/api/auth/google/callback`
   as an authorized redirect URI on the Google OAuth client (and
   `https://<your-domain>` as a JavaScript origin).
5. Deploy. Every build runs `prisma migrate deploy` and `prisma/bootstrap.ts`
   before `next build` (`bun run vercel-build`). On a brand-new database the
   bootstrap creates the store settings row and loads the demo catalog; after
   that it does nothing. If preview deployments share the production
   database, they migrate it too; give previews their own database branch if
   that matters.
6. Sign in at `/admin/login`: the `BOOTSTRAP_ADMIN_EMAIL` super admin can use
   Google right away. To use a password instead, open `/admin/setup`, paste
   `SETUP_TOKEN` and set it; the page closes once a super admin has a password.
7. In the admin panel, open Store settings to set the delivery fee, payment
   methods, contact details and low stock threshold, load the demo catalog if
   you want one, and review the draft pages under Policies.

## Admin sign-in

- **Super admins** (developers) manage everything, including store settings,
  demo data and admin accounts. **Editors** (staff) manage orders, the
  catalog, categories and messages.
- Everyone signs in at `/admin/login` with email and password. Google sign-in
  shows up too once `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` are set; it
  only lets in emails that already have an admin account.
- Passwords are hashed with scrypt. Five wrong passwords lock the account for
  15 minutes. Changing a password signs out the account's other sessions.
- Super admins add more super admins and editors under Admin Users (role,
  optional starting password), change roles, reset passwords and remove
  access. The bootstrap super admin is protected from being demoted or removed. Everyone changes their own password under Your account.

## Orders and payments

Checkout is guest-only. The server re-prices every line from the database,
checks stock and takes it in the same transaction, so two shoppers can't buy
the last watch. Payment methods are pay on delivery and bank transfer (the
bank details come from Store settings and show on the order page). Nothing is
charged online yet; an online provider such as Chapa or Telebirr can be added
as another `PaymentMethod` later. Staff move orders through Received,
Confirmed, Out for delivery and Delivered; cancelling returns the stock.

## Stock

Each variant has a stock count. Orders take stock and cancelling puts it back,
and every change (orders, cancellations, manual adjustments, edits) is logged
with who made it. Staff count and adjust stock under **Inventory** in the admin
panel, which also lists low and sold-out variants and the recent history.
Shoppers see "Only N left" at or below the low stock threshold in Store
settings (default 3) and "Sold out" at zero; sold-out watches sink to the end
of the grid and the bag never holds more than is in stock.

## Policies

Returns, delivery, terms and privacy pages start with built-in drafts written
for an Addis Ababa watch store and show a Draft note. Super admins edit,
preview and publish them under **Policies** in the admin panel. They're linked
from the footer and next to the Place order button. Have them checked before
relying on them.

## Custom domain

No domain is hard-coded. See [docs/custom-domain.md](docs/custom-domain.md)
for attaching one in Vercel, DNS and Google sign-in.

## Email and newsletter

Nothing is emailed until a provider is set (`RESEND_API_KEY` and `MAIL_FROM`). Until
then the newsletter is single opt-in and contact messages wait in Admin > Messages.
See [docs/email.md](docs/email.md).

## Order tracking and notifications

Customers find an order with its number (DX-XXXXXX) and their phone at `/track-order`,
and see a timeline of what happened and the expected delivery days. Staff move orders
through their statuses in Admin > Orders, optionally with a message for the customer.
Each change produces an SMS (and an email when the customer gave one) that is logged in
Admin > Notifications but not sent until providers are connected. See
[docs/notifications.md](docs/notifications.md).

## Demo data

The demo catalog uses a placeholder brand ("Sample Watch Co.") and Unsplash
photos (free under the Unsplash License, credits in
[docs/demo-data.md](docs/demo-data.md)). Every demo item is labelled "Demo
listing" in the store. Super admins load or remove it from Store settings;
unticking "Demo listing" on an item keeps it when the demo catalog is removed.

### Image storage

Uploads go straight from the browser to storage, then the API records them.

On Vercel the project uses **Vercel Blob** (store `doxa-images`, connected to
the project, which sets `BLOB_READ_WRITE_TOKEN`). The API hands the browser a
short-lived client token locked to one file path, image type and size limit.
When `BLOB_READ_WRITE_TOKEN` isn't set, any S3-compatible bucket works through
presigned URLs instead; Cloudflare R2 is a good choice. For R2:

- Create a bucket and an R2 API token with Object Read & Write on it. Use the
  account's S3 endpoint as `S3_ENDPOINT` and `auto` as `S3_REGION`.
- Turn on public access (the r2.dev URL or a custom domain) and use that URL
  as `ASSET_PUBLIC_BASE_URL`.
- Add a CORS rule allowing `PUT` with the `Content-Type` header from your site's
  origin, so browsers can upload with presigned URLs.

The existing MinIO bucket also keeps working: point `S3_ENDPOINT` at its
public endpoint.

## Git hooks

A pre-commit hook (Husky + lint-staged) runs the typecheck and lint on every
commit that touches TypeScript. It activates on `bun install`.

## CI/CD

GitHub Actions workflows live in `.github/workflows/`:

- **`ci.yml`** runs on every pull request and push to `main`: typecheck, lint,
  unit tests, migrations against a real Postgres service container, and a
  production build.
- **`release.yml`** runs when a `v*.*.*` tag is pushed: re-runs CI, then
  builds and pushes one Docker image (`<username>/doxa`) and cuts a GitHub
  Release with generated notes.

Releasing requires two repo secrets (Settings -> Secrets and variables ->
Actions): `DOCKERHUB_USERNAME` and a `DOCKERHUB_TOKEN` (an access token, not
your password).

## Editor configuration

Repository-specific Zed settings live in `.zed/settings.json` and configure the
TypeScript language server to use the workspace TypeScript SDK.
