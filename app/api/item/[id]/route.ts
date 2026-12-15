import { NextResponse } from "next/server";
import { deleteStoredObjects } from "@/lib/server/asset/cleanup";
import { requireEditor } from "@/lib/server/auth/session";
import { invalidateCategories, invalidateItems } from "@/lib/server/catalog";
import { db } from "@/lib/server/db";
import { handler, parseBody } from "@/lib/server/http";
import { updateItemSchema } from "@/lib/server/item/schema";
import { deleteItem, getItemDetails, updateItem } from "@/lib/server/item/service";

export const GET = handler(
  async (_request: Request, { params }: RouteContext<"/api/item/[id]">) => {
    const { id } = await params;
    return NextResponse.json(await getItemDetails(db(), id));
  },
);

export const PATCH = handler(
  async (request: Request, { params }: RouteContext<"/api/item/[id]">) => {
    await requireEditor();
    const { id } = await params;
    const item = await updateItem(db(), id, await parseBody(request, updateItemSchema));
    invalidateItems(id);
    invalidateCategories();
    return NextResponse.json(item);
  },
);

export const DELETE = handler(
  async (_request: Request, { params }: RouteContext<"/api/item/[id]">) => {
    await requireEditor();
    const { id } = await params;
    const keys = await deleteItem(db(), id);
    await deleteStoredObjects(keys);
    invalidateItems(id);
    invalidateCategories();
    return new NextResponse(null, { status: 204 });
  },
);
