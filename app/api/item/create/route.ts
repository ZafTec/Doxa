import { NextResponse } from "next/server";
import { requireEditor } from "@/lib/server/auth/session";
import { invalidateItems } from "@/lib/server/catalog";
import { db } from "@/lib/server/db";
import { handler, parseBody } from "@/lib/server/http";
import { createItemSchema } from "@/lib/server/item/schema";
import { createItem } from "@/lib/server/item/service";
import { recordAudit } from "@/lib/server/audit/service";

export const POST = handler(async (request: Request) => {
  const admin = await requireEditor();
  const item = await createItem(db(), await parseBody(request, createItemSchema));
  await recordAudit(db(), admin, "product.create", `Added a ${item.brand} product`);
  invalidateItems();
  return NextResponse.json(item, { status: 201 });
});
