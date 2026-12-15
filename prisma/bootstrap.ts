/**
 * Runs on every Vercel build, right after migrations (see `vercel-build`).
 * It only acts on a database that has never had store settings: it creates
 * the settings row and, if the catalog is empty, loads the demo catalog so a
 * fresh deployment has something to show. After that first run it does
 * nothing, so removing the demo catalog in the admin sticks.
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
