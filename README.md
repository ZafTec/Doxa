# Doxa

Doxa is a watch storefront with an admin panel, built as a single Next.js app
(App Router). The storefront, the admin panel and the JSON API (`app/api/*`
route handlers) all deploy together, on Vercel or as one Docker image.

| Piece          | Where                                   |
| -------------- | --------------------------------------- |
| Storefront     | `app/(storefront)`                      |
| Admin panel    | `app/admin` (Google sign-in, allowlist) |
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

The app runs on `http://localhost:3000`. The seed clears existing catalog data
before inserting fixtures, so don't run it against a database you need to keep.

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
bun run db:seed            # Reset and seed catalog fixtures
bun run db:setup           # Apply migrations and seed fixtures
bun run db:studio          # Open Prisma Studio
```

## API

The admin forms call these routes with the session cookie. Public routes need
no auth; the rest need an admin session (`EDITOR` or `SUPER_ADMIN`, or
`SUPER_ADMIN` only where marked).

| Method | Route                              | Access        |
| ------ | ---------------------------------- | ------------- |
| GET    | `/api/item`                        | public        |
| GET    | `/api/item/:id`                    | public        |
| POST   | `/api/item/create`                 | admin         |
| POST   | `/api/item/createItemVariant`      | admin         |
| GET    | `/api/category`                    | public        |
| POST   | `/api/category/create`             | admin         |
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
| GET    | `/api/auth/google`                 | starts sign-in |
| GET    | `/api/auth/google/callback`        | Google redirect |
| GET    | `/api/auth/me`                     | admin         |
| POST   | `/api/auth/logout`                 | admin         |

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
   `NEXT_PUBLIC_SITE_URL`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`,
   `JWT_SECRET`, `BOOTSTRAP_ADMIN_EMAIL`, and the `S3_*` and
   `ASSET_PUBLIC_BASE_URL` storage settings.
4. Add `https://<your-domain>/api/auth/google/callback` as an authorized
   redirect URI on the Google OAuth client.
5. Deploy. Every build runs `prisma migrate deploy` before `next build`
   (`bun run vercel-build`). If preview deployments share the production
   database, they migrate it too; give previews their own database branch if
   that matters.
6. Seed the first admin once, from your machine, against the production
   database: `BOOTSTRAP_ADMIN_EMAIL=you@example.com bun run db:seed`. The seed
   also resets catalog data, so run it only on a fresh database.

### Image storage

Uploads go straight from the browser to the bucket through presigned URLs,
then the API records them. Any S3-compatible store works; Cloudflare R2 is the
suggested default (10 GB storage free, no egress fees). For R2:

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
