import { NextResponse } from "next/server";
import { db } from "@/lib/server/db";
import { handler, parseBody } from "@/lib/server/http";
import { newsletterSchema, subscribeToNewsletter } from "@/lib/server/inbox/service";

export const POST = handler(async (request: Request) => {
  await subscribeToNewsletter(db(), await parseBody(request, newsletterSchema));
  return NextResponse.json({ ok: true }, { status: 201 });
});
