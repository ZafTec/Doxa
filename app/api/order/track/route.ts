import { NextResponse } from "next/server";
import { db } from "@/lib/server/db";
import { handler, notFound, parseBody } from "@/lib/server/http";
import { trackOrderSchema } from "@/lib/server/order/schema";
import { trackOrder } from "@/lib/server/order/service";

/** Public: order number + checkout phone -> the private order link token. */
export const POST = handler(async (request: Request) => {
  const { number, phone } = await parseBody(request, trackOrderSchema);
  const found = await trackOrder(db(), number, phone);
  if (!found) throw notFound("No order matches that number and phone");
  return NextResponse.json(found);
});
