/**
 * Runs on every Vercel build, right after migrations (see `vercel-build`).
 *
 * 1. BOOTSTRAP_ADMIN_EMAIL, when set, is kept as a protected SUPER_ADMIN
 *    (upsert, so it's safe on every build). They sign in with Google, or set
 *    a password at /admin/setup or on their account page.
 * 2. Only on a database that has never had store settings: creates the
 *    settings row and, if the catalog is empty, loads the demo catalog. After
 *    that first run it does nothing, so removing the demo catalog sticks.
 */

import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "./generated/client";
import { loadDemoCatalog } from "../lib/server/demo/catalog";

const connectionString = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;

async function main() {
  if (!connectionString) {
    console.log("bootstrap: no DATABASE_URL, skipping");
    return;
  }
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
  try {
    const bootstrapEmail = process.env.BOOTSTRAP_ADMIN_EMAIL?.trim().toLowerCase();
    if (bootstrapEmail) {
      await prisma.adminUser.upsert({
        where: { email: bootstrapEmail },
        update: { role: "SUPER_ADMIN", isProtected: true },
        create: { email: bootstrapEmail, role: "SUPER_ADMIN", isProtected: true },
      });
      console.log("bootstrap: protected super admin ensured");
    }

    const settings = await prisma.storeSettings.findUnique({ where: { id: 1 } });
    if (settings) {
      console.log("bootstrap: store already set up, nothing to do");
      return;
    }
    await prisma.storeSettings.create({ data: { id: 1 } });
    const items = await prisma.item.count();
    if (items === 0) {
      const { items: loaded, variants } = await loadDemoCatalog(prisma);
      console.log(`bootstrap: loaded demo catalog (${loaded} items, ${variants} variants)`);
    } else {
      console.log("bootstrap: catalog already has items, demo catalog not loaded");
    }
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
