import { NextResponse } from "next/server";
import { db } from "@/lib/server/db";
import { handler, parseBody } from "@/lib/server/http";
import { quoteOrderSchema } from "@/lib/server/order/schema";
import { quoteOrder } from "@/lib/server/order/service";

/** Public: prices a bag from the database (current prices, stock, delivery fee). */
export const POST = handler(async (request: Request) => {
  const { lines } = await parseBody(request, quoteOrderSchema);
  return NextResponse.json(await quoteOrder(db(), lines));
});
