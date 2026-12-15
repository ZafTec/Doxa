/**
 * Database seed. Run with: `bun run db:seed` (from the repo root).
 *
 * Loads the demo catalog (placeholder brand, Unsplash stock photos, every item
 * marked `isDemo`) from lib/server/demo/catalog.ts - the same code behind the
 * admin panel's "Load demo catalog" button. Real (non-demo) items are never
 * touched, and running it again replaces the demo items instead of
 * duplicating them.
 *
 * Optional: BOOTSTRAP_ADMIN_EMAIL creates a protected SUPER_ADMIN for Google
 * sign-in. For email + password, use /admin/setup with SETUP_TOKEN instead.
 */

import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "./generated/client";
import { loadDemoCatalog } from "../lib/server/demo/catalog";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL is required. Copy .env.example to .env and configure PostgreSQL.");
}

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

async function main() {
  console.log("⟳ loading demo catalog…");
  const { items, variants } = await loadDemoCatalog(prisma);
  console.log(`✓ demo catalog loaded - ${items} items, ${variants} variants.`);

  await prisma.storeSettings.upsert({ where: { id: 1 }, update: {}, create: { id: 1 } });

  const bootstrapEmail = process.env.BOOTSTRAP_ADMIN_EMAIL?.trim().toLowerCase();
  if (bootstrapEmail) {
    await prisma.adminUser.upsert({
      where: { email: bootstrapEmail },
      update: { isProtected: true },
      create: { email: bootstrapEmail, role: "SUPER_ADMIN", isProtected: true },
    });
    console.log(`✓ bootstrap SUPER_ADMIN ensured for ${bootstrapEmail}`);
  } else {
    console.warn("⚠ BOOTSTRAP_ADMIN_EMAIL not set - create the first super admin at /admin/setup.");
  }
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
