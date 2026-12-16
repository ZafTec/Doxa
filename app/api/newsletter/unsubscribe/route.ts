import { NextResponse } from "next/server";
import { db } from "@/lib/server/db";
import { badRequest, handler } from "@/lib/server/http";
import { unsubscribeSchema } from "@/lib/server/newsletter/schema";
import { unsubscribeByEmail, unsubscribeByToken } from "@/lib/server/newsletter/service";
import { enforceRateLimit, RATE_LIMITS } from "@/lib/server/rate-limit";
import { clientIp, hashIp } from "@/lib/server/request";

/**
 * POST ?token=... is RFC 8058 one-click unsubscribe (mail apps send it from
 * the List-Unsubscribe header). The page sends JSON { token } or { email }.
 */
export const POST = handler(async (request: Request) => {
  const prisma = db();
  const queryToken = new URL(request.url).searchParams.get("token");
  if (queryToken) {
    const { email } = await unsubscribeByToken(prisma, queryToken.slice(0, 100));
    return NextResponse.json({ ok: true, email });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw badRequest("Request body must be valid JSON");
  }
  const input = unsubscribeSchema.parse(body);
  if ("token" in input) {
    const { email } = await unsubscribeByToken(prisma, input.token);
    return NextResponse.json({ ok: true, email });
  }
  if (input.website) throw badRequest("Request failed");
  await enforceRateLimit(prisma, RATE_LIMITS.unsubscribe, hashIp(clientIp(request)));
  await unsubscribeByEmail(prisma, input.email);
  return NextResponse.json({ ok: true, email: null });
});
