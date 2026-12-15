import { NextResponse } from "next/server";
import { deleteStoredObjects } from "@/lib/server/asset/cleanup";
import { requireEditor } from "@/lib/server/auth/session";
import { invalidateItems } from "@/lib/server/catalog";
import { db } from "@/lib/server/db";
import { handler, parseBody } from "@/lib/server/http";
import { updateItemVariantSchema } from "@/lib/server/item/schema";
import { deleteItemVariant, updateItemVariant } from "@/lib/server/item/service";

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
    invalidateItems(variant.itemId);
    return NextResponse.json(variant);
  },
);

export const DELETE = handler(
  async (_request: Request, { params }: RouteContext<"/api/item/variant/[id]">) => {
    await requireEditor();
    const { id } = await params;
    const { itemId, keys } = await deleteItemVariant(db(), id);
    await deleteStoredObjects(keys);
    invalidateItems(itemId);
    return new NextResponse(null, { status: 204 });
  },
);
