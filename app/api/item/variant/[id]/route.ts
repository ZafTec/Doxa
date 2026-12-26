import { NextResponse } from "next/server";
import { deleteStoredObjects } from "@/lib/server/asset/cleanup";
import { requireEditor } from "@/lib/server/auth/session";
import { invalidateItems } from "@/lib/server/catalog";
import { db } from "@/lib/server/db";
import { handler, parseBody } from "@/lib/server/http";
import { updateItemVariantSchema } from "@/lib/server/item/schema";
import { deleteItemVariant, updateItemVariant } from "@/lib/server/item/service";
import { recordAudit } from "@/lib/server/audit/service";

export const PATCH = handler(
  async (request: Request, { params }: RouteContext<"/api/item/variant/[id]">) => {
    const admin = await requireEditor();
    const { id } = await params;
    const variant = await updateItemVariant(
      db(),
      id,
      await parseBody(request, updateItemVariantSchema),
      admin.name ?? admin.email,
    );
    await recordAudit(db(), admin, "product.colour.update", `Edited ${variant.name} (${variant.color})`);
    invalidateItems(variant.itemId);
    return NextResponse.json(variant);
  },
);

export const DELETE = handler(
  async (_request: Request, { params }: RouteContext<"/api/item/variant/[id]">) => {
    const admin = await requireEditor();
    const { id } = await params;
    const gone = await db().itemVariant.findUnique({ where: { id }, select: { name: true, color: true } });
    const { itemId, keys } = await deleteItemVariant(db(), id);
    await deleteStoredObjects(keys);
    await recordAudit(db(), admin, "product.colour.delete", `Deleted colour ${gone?.color ?? ""} of ${gone?.name ?? "a product"}`);
    invalidateItems(itemId);
    return new NextResponse(null, { status: 204 });
  },
);
