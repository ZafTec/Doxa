import { NextResponse } from "next/server";
import { requireSuperAdmin } from "@/lib/server/auth/session";
import { invalidateCategories, invalidateItems } from "@/lib/server/catalog";
import { db } from "@/lib/server/db";
import { handler } from "@/lib/server/http";
import { loadDemoCatalog, removeDemoCatalog } from "@/lib/server/demo/catalog";

/** Super admin: (re)load the demo catalog. */
export const POST = handler(async () => {
  await requireSuperAdmin();
  const result = await loadDemoCatalog(db());
  invalidateItems();
  invalidateCategories();
  return NextResponse.json(result, { status: 201 });
});

/** Super admin: remove every demo item. */
export const DELETE = handler(async () => {
  await requireSuperAdmin();
  const result = await removeDemoCatalog(db());
  invalidateItems();
  invalidateCategories();
  return NextResponse.json(result);
});
