import { NextResponse } from "next/server";
import { assetService } from "@/lib/server/asset";
import { requireEditor } from "@/lib/server/auth/session";
import { invalidateItems } from "@/lib/server/catalog";
import { handler } from "@/lib/server/http";
import { db } from "@/lib/server/db";
import { recordAudit } from "@/lib/server/audit/service";

/** Public: image URLs for an item variant (`id` is the variant id), in display order. */
export const GET = handler(async (_request: Request, { params }: RouteContext<"/api/asset/[id]">) => {
  const { id } = await params;
  return NextResponse.json(await assetService().assetUrlsForVariant(id));
});

/** Admin: deletes one asset (`id` is the asset id) from storage and the database. */
export const DELETE = handler(
  async (_request: Request, { params }: RouteContext<"/api/asset/[id]">) => {
    const admin = await requireEditor();
    const { id } = await params;
    const result = await assetService().deleteAsset(id);
    await recordAudit(db(), admin, "photo.delete", "Deleted a product photo");
    invalidateItems();
    return NextResponse.json(result);
  },
);
