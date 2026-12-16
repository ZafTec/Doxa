import { NextResponse } from "next/server";
import { db } from "@/lib/server/db";
import { handler, notFound, parseBody } from "@/lib/server/http";
import { trackOrderSchema } from "@/lib/server/order/schema";
import { trackOrder } from "@/lib/server/order/service";
import { RATE_LIMITS, enforceRateLimit } from "@/lib/server/rate-limit";
import { clientIp, hashIp } from "@/lib/server/request";

/** Public: order number + checkout phone -> the private order link token. */
export const POST = handler(async (request: Request) => {
  // Per-IP limit so order numbers and phones can't be guessed in bulk.
  await enforceRateLimit(db(), RATE_LIMITS.track, hashIp(clientIp(request)));
  const { number, phone } = await parseBody(request, trackOrderSchema);
  const found = await trackOrder(db(), number, phone);
  if (!found) throw notFound("No order matches that number and phone");
  return NextResponse.json(found);
});
