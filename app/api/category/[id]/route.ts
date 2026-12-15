import { NextResponse } from "next/server";
import { requireEditor } from "@/lib/server/auth/session";
import { invalidateCategories, invalidateItems } from "@/lib/server/catalog";
import { createCategorySchema } from "@/lib/server/category/schema";
import { deleteCategory, updateCategory } from "@/lib/server/category/service";
import { db } from "@/lib/server/db";
import { handler, parseBody } from "@/lib/server/http";

export const PATCH = handler(
  async (request: Request, { params }: RouteContext<"/api/category/[id]">) => {
    await requireEditor();
    const { id } = await params;
    const category = await updateCategory(db(), id, await parseBody(request, createCategorySchema));
    invalidateCategories();
    invalidateItems();
    return NextResponse.json(category);
  },
);

export const DELETE = handler(
  async (_request: Request, { params }: RouteContext<"/api/category/[id]">) => {
    await requireEditor();
    const { id } = await params;
    await deleteCategory(db(), id);
    invalidateCategories();
    return new NextResponse(null, { status: 204 });
  },
);
