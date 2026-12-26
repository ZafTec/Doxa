import { NextResponse, after } from "next/server";
import { requireEditor } from "@/lib/server/auth/session";
import { invalidateItems } from "@/lib/server/catalog";
import { db } from "@/lib/server/db";
import { handler, parseBody } from "@/lib/server/http";
import { updateOrderSchema } from "@/lib/server/order/schema";
import { updateOrder } from "@/lib/server/order/service";
import { notifyOrder } from "@/lib/server/notify";
import { TEMPLATE_FOR_STATUS } from "@/lib/server/notify/templates";
import { orderFor } from "@/lib/server/audit/reads";
import { recordAudit } from "@/lib/server/audit/service";

export const GET = handler(
  async (_request: Request, { params }: RouteContext<"/api/admin/order/[id]">) => {
    const admin = await requireEditor();
    const { id } = await params;
    return NextResponse.json(await orderFor(db(), admin.role, id));
  },
);

export const PATCH = handler(
  async (request: Request, { params }: RouteContext<"/api/admin/order/[id]">) => {
    const admin = await requireEditor();
    const { id } = await params;
    const input = await parseBody(request, updateOrderSchema);
    const { order, statusChangedTo } = await updateOrder(db(), id, admin.name ?? admin.email, input);
    await recordAudit(
      db(),
      admin,
      "order.update",
      statusChangedTo ? `Moved order ${order.number} to ${statusChangedTo.toLowerCase().replaceAll("_", " ")}` : `Updated order ${order.number}`,
    );
    if (statusChangedTo === "CANCELLED") invalidateItems();
    if (statusChangedTo) {
      // Sent (or logged) after the response, so a slow SMS gateway never holds up the admin.
      const template = TEMPLATE_FOR_STATUS[statusChangedTo];
      after(() => notifyOrder({ orderId: id, template, staffMessage: input.customerMessage }));
    }
    return NextResponse.json(await orderFor(db(), admin.role, order.id));
  },
);
