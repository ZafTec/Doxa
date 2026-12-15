import { NextResponse } from "next/server";
import { invalidateItems } from "@/lib/server/catalog";
import { db } from "@/lib/server/db";
import { handler, parseBody } from "@/lib/server/http";
import { createOrderSchema } from "@/lib/server/order/schema";
import { createOrder } from "@/lib/server/order/service";

/** Public: places a guest order. Returns the number and the private link token. */
export const POST = handler(async (request: Request) => {
  const order = await createOrder(db(), await parseBody(request, createOrderSchema));
  // Stock changed, so the catalog's "in stock" counts must refresh.
  invalidateItems();
  return NextResponse.json(order, { status: 201 });
});
