import { NextResponse } from "next/server";
import { requireEditor } from "@/lib/server/auth/session";
import { invalidateCategories } from "@/lib/server/catalog";
import { createCategorySchema } from "@/lib/server/category/schema";
import { createCategory } from "@/lib/server/category/service";
import { db } from "@/lib/server/db";
import { handler, parseBody } from "@/lib/server/http";
import { recordAudit } from "@/lib/server/audit/service";

export const POST = handler(async (request: Request) => {
  const admin = await requireEditor();
  const category = await createCategory(db(), await parseBody(request, createCategorySchema));
  await recordAudit(db(), admin, "category.create", `Added category ${category.name}`);
  invalidateCategories();
  return NextResponse.json(category, { status: 201 });
});
