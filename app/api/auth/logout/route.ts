import { NextResponse } from "next/server";
import { ACCESS_TOKEN_COOKIE } from "@/lib/server/auth/cookie";
import { requireAdmin } from "@/lib/server/auth/session";
import { handler } from "@/lib/server/http";
import { db } from "@/lib/server/db";
import { recordAudit } from "@/lib/server/audit/service";

export const POST = handler(async () => {
  const admin = await requireAdmin();
  await recordAudit(db(), admin, "auth.signout", "Signed out");
  const response = NextResponse.json({ ok: true }, { status: 201 });
  response.cookies.set(ACCESS_TOKEN_COOKIE, "", { path: "/", maxAge: 0 });
  return response;
});
