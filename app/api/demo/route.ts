import { NextResponse } from "next/server";
import { requireSuperAdmin } from "@/lib/server/auth/session";
import { invalidateCategories, invalidateItems } from "@/lib/server/catalog";
import { db } from "@/lib/server/db";
import { handler } from "@/lib/server/http";
import { loadDemoCatalog, removeDemoCatalog } from "@/lib/server/demo/catalog";
import { recordAudit } from "@/lib/server/audit/service";

/** Super admin: (re)load the demo catalog. */
export const POST = handler(async () => {
  const admin = await requireSuperAdmin();
  const result = await loadDemoCatalog(db());
  await recordAudit(db(), admin, "demo.load", "Loaded the demo products");
  invalidateItems();
  invalidateCategories();
  return NextResponse.json(result, { status: 201 });
});

/** Super admin: remove every demo item. */
export const DELETE = handler(async () => {
  const admin = await requireSuperAdmin();
  const result = await removeDemoCatalog(db());
  await recordAudit(db(), admin, "demo.remove", "Removed the demo products");
  invalidateItems();
  invalidateCategories();
  return NextResponse.json(result);
});
