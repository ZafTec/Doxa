import { NextResponse } from "next/server";
import { db } from "@/lib/server/db";
import { handler, parseBody } from "@/lib/server/http";
import { contactSchema, saveContactMessage } from "@/lib/server/inbox/service";

/** Public: contact form. Messages show up in the admin panel under Messages. */
export const POST = handler(async (request: Request) => {
  await saveContactMessage(db(), await parseBody(request, contactSchema));
  return NextResponse.json({ ok: true }, { status: 201 });
});
