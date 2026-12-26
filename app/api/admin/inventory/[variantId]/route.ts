import { NextResponse } from "next/server";
import { requireEditor } from "@/lib/server/auth/session";
import { invalidateItems } from "@/lib/server/catalog";
import { db } from "@/lib/server/db";
import { handler, parseBody } from "@/lib/server/http";
import { adjustStockSchema } from "@/lib/server/inventory/schema";
import { adjustStock } from "@/lib/server/inventory/service";
import { movementsFor } from "@/lib/server/audit/reads";
import { recordAudit } from "@/lib/server/audit/service";

/** Stock history for one variant. */
export const GET = handler(
  async (_request: Request, { params }: RouteContext<"/api/admin/inventory/[variantId]">) => {
    const admin = await requireEditor();
    const { variantId } = await params;
    return NextResponse.json(await movementsFor(db(), admin.role, { variantId, limit: 50 }));
  },
);

/** Adjust (+/-) or set a variant's stock. Logged with who did it. */
export const PATCH = handler(
  async (request: Request, { params }: RouteContext<"/api/admin/inventory/[variantId]">) => {
    const admin = await requireEditor();
    const { variantId } = await params;
    const result = await adjustStock(db(), variantId, await parseBody(request, adjustStockSchema), admin.name ?? admin.email);
    invalidateItems(result.itemId);
    await recordAudit(db(), admin, "stock.adjust", `Changed stock to ${result.stock}`);
    return NextResponse.json(result);
  },
);
