import { NextResponse } from "next/server";
import { requireEditor } from "@/lib/server/auth/session";
import { invalidateItems } from "@/lib/server/catalog";
import { db } from "@/lib/server/db";
import { handler, parseBody } from "@/lib/server/http";
import { createItemVariantSchema } from "@/lib/server/item/schema";
import { createItemVariant } from "@/lib/server/item/service";
import { recordAudit } from "@/lib/server/audit/service";

export const POST = handler(async (request: Request) => {
  const admin = await requireEditor();
  const variant = await createItemVariant(db(), await parseBody(request, createItemVariantSchema));
  await recordAudit(db(), admin, "product.colour", `Added colour ${variant.color} to ${variant.name}`);
  invalidateItems(variant.itemId);
  return NextResponse.json(variant, { status: 201 });
});
