import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/prisma/generated/client";

// One client per server instance. In dev, Next's hot reload re-evaluates
// modules, so the client is parked on globalThis to avoid leaking a new
// connection pool on every edit. On Vercel each function instance keeps its
// own small pool; DATABASE_URL should point at a pooled connection (Neon's
// default DATABASE_URL already does).
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createClient(): PrismaClient {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error(
      "DATABASE_URL is required. Copy .env.example to .env and configure PostgreSQL.",
    );
  }
  const adapter = new PrismaPg({ connectionString, max: 5 });
  return new PrismaClient({ adapter });
}

/** Lazily created so pages that only read the DB can still build without one. */
export function db(): PrismaClient {
  globalForPrisma.prisma ??= createClient();
  return globalForPrisma.prisma;
}
