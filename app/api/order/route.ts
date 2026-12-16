import { NextResponse, after } from "next/server";
import { invalidateItems } from "@/lib/server/catalog";
import { db } from "@/lib/server/db";
import { handler, parseBody } from "@/lib/server/http";
import { createOrderSchema } from "@/lib/server/order/schema";
import { createOrder } from "@/lib/server/order/service";
import { signUpForNewsletter } from "@/lib/server/newsletter/signup";
import { notifyOrder } from "@/lib/server/notify";

/** Public: places a guest order. Returns the number and the private link token. */
export const POST = handler(async (request: Request) => {
  const input = await parseBody(request, createOrderSchema);
  const order = await createOrder(db(), input);
  // Stock changed, so the catalog's "in stock" counts must refresh.
  invalidateItems();
  if (input.newsletterOptIn && input.email) {
    // The order is placed either way; a newsletter hiccup must not fail checkout.
    await signUpForNewsletter(db(), { email: input.email, source: "CHECKOUT" }).catch((err) => {
      console.error("[newsletter] checkout opt-in failed", err);
    });
  }
  after(() => notifyOrder({ number: order.number, template: "ORDER_PLACED" }));
  return NextResponse.json(order, { status: 201 });
});
