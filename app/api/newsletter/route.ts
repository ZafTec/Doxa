import { NextResponse } from "next/server";
import { db } from "@/lib/server/db";
import { badRequest, handler, parseBody } from "@/lib/server/http";
import { subscribeSchema } from "@/lib/server/newsletter/schema";
import { signUpForNewsletter } from "@/lib/server/newsletter/signup";
import { enforceRateLimit, RATE_LIMITS } from "@/lib/server/rate-limit";
import { clientIp, hashIp } from "@/lib/server/request";

/** Public: newsletter sign-up from the footer, newsletter page or contact page. */
export const POST = handler(async (request: Request) => {
  const input = await parseBody(request, subscribeSchema);
  if (input.website) throw badRequest("Sign-up failed");
  const prisma = db();
  await enforceRateLimit(prisma, RATE_LIMITS.newsletter, hashIp(clientIp(request)));
  const { outcome } = await signUpForNewsletter(prisma, { email: input.email, source: input.source });
  return NextResponse.json({ ok: true, outcome }, { status: 201 });
});
