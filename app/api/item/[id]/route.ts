import { NextResponse } from "next/server";
import { deleteStoredObjects } from "@/lib/server/asset/cleanup";
import { requireEditor } from "@/lib/server/auth/session";
import { invalidateCategories, invalidateItems } from "@/lib/server/catalog";
import { db } from "@/lib/server/db";
import { handler, parseBody } from "@/lib/server/http";
import { updateItemSchema } from "@/lib/server/item/schema";
import { deleteItem, getItemDetails, updateItem } from "@/lib/server/item/service";
import { recordAudit } from "@/lib/server/audit/service";

export const GET = handler(
  async (_request: Request, { params }: RouteContext<"/api/item/[id]">) => {
    const { id } = await params;
    return NextResponse.json(await getItemDetails(db(), id));
  },
);

export const PATCH = handler(
  async (request: Request, { params }: RouteContext<"/api/item/[id]">) => {
    const admin = await requireEditor();
    const { id } = await params;
    const item = await updateItem(db(), id, await parseBody(request, updateItemSchema));
    await recordAudit(db(), admin, "product.update", `Edited a ${item.brand} product`);
    invalidateItems(id);
    invalidateCategories();
    return NextResponse.json(item);
  },
);

export const DELETE = handler(
  async (_request: Request, { params }: RouteContext<"/api/item/[id]">) => {
    const admin = await requireEditor();
    const { id } = await params;
    const gone = await db().item.findUnique({ where: { id }, select: { brand: true, description: true } });
    const keys = await deleteItem(db(), id);
    await deleteStoredObjects(keys);
    await recordAudit(db(), admin, "product.delete", `Deleted a ${gone?.brand ?? ""} product`);
    invalidateItems(id);
    invalidateCategories();
    return new NextResponse(null, { status: 204 });
  },
);
