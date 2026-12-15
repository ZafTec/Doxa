# Self-hosted image of the whole app (storefront, admin and API). Vercel
# doesn't use this; it builds from the repo directly (see vercel.json).
ARG BUN_VERSION=1.3.14

# ---- deps: installed once, cached across builds. The Prisma schema is
# needed here because `postinstall` runs `prisma generate`. ----
FROM oven/bun:${BUN_VERSION}-slim AS deps
WORKDIR /app
COPY package.json bun.lock prisma.config.ts ./
COPY prisma ./prisma
RUN bun install --frozen-lockfile

# ---- build: `next build` with NEXT_OUTPUT=standalone produces a minimal,
# self-contained server bundle (see next.config.ts) ----
FROM oven/bun:${BUN_VERSION}-slim AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/prisma/generated ./prisma/generated
COPY . .

# NEXT_PUBLIC_* vars and the asset host are inlined at build time, not read
# at runtime - override these with --build-arg for a real deployment.
ARG NEXT_PUBLIC_SITE_URL=http://localhost:3000
ARG ASSET_PUBLIC_BASE_URL=
ENV NEXT_PUBLIC_SITE_URL=${NEXT_PUBLIC_SITE_URL}
ENV ASSET_PUBLIC_BASE_URL=${ASSET_PUBLIC_BASE_URL}
ENV NEXT_OUTPUT=standalone
ENV NEXT_TELEMETRY_DISABLED=1

RUN bun run build

# ---- runtime: minimal image, Bun runs the standalone server directly.
# Apply migrations separately (`bun run db:migrate:deploy`) before starting. ----
FROM oven/bun:${BUN_VERSION}-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

COPY --from=build /app/public ./public
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static

EXPOSE 3000
CMD ["bun", "server.js"]
