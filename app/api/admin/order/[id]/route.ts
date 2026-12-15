import { NextResponse } from "next/server";
import { requireEditor } from "@/lib/server/auth/session";
import { invalidateItems } from "@/lib/server/catalog";
import { db } from "@/lib/server/db";
import { handler, parseBody } from "@/lib/server/http";
import { updateOrderSchema } from "@/lib/server/order/schema";
import { getAdminOrder, updateOrder } from "@/lib/server/order/service";

export const GET = handler(
  async (_request: Request, { params }: RouteContext<"/api/admin/order/[id]">) => {
    await requireEditor();
    const { id } = await params;
    return NextResponse.json(await getAdminOrder(db(), id));
  },
);

export const PATCH = handler(
  async (request: Request, { params }: RouteContext<"/api/admin/order/[id]">) => {
    const admin = await requireEditor();
    const { id } = await params;
    const input = await parseBody(request, updateOrderSchema);
    const order = await updateOrder(db(), id, admin.name ?? admin.email, input);
    if (input.status === "CANCELLED") invalidateItems();
    return NextResponse.json(order);
  },
);
