// Prisma CLI configuration (generate, migrate, seed, studio).
import "dotenv/config";
import { defineConfig } from "prisma/config";

// Migrations need a direct (unpooled) connection: PgBouncer-style poolers
// in transaction mode can't run them. Vercel's Neon integration exposes the
// direct URL as DATABASE_URL_UNPOOLED; elsewhere DATABASE_URL is used as-is.
const migrationUrl =
  process.env["DATABASE_URL_UNPOOLED"] ?? process.env["DIRECT_URL"] ?? process.env["DATABASE_URL"];

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "bun ./prisma/seed.ts",
  },
  datasource: {
    url: migrationUrl,
  },
});
