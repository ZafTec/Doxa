import { NextResponse } from "next/server";
import { setupSchema } from "@/lib/server/admin-user/schema";
import { ACCESS_TOKEN_COOKIE, accessTokenCookieOptions } from "@/lib/server/auth/cookie";
import { createFirstSuperAdmin } from "@/lib/server/auth/setup";
import { issueToken } from "@/lib/server/auth/token";
import { db } from "@/lib/server/db";
import { handler, parseBody } from "@/lib/server/http";
import { recordAudit } from "@/lib/server/audit/service";

export const POST = handler(async (request: Request) => {
  const admin = await createFirstSuperAdmin(db(), await parseBody(request, setupSchema));
  await recordAudit(db(), admin, "auth.setup", "Set up the first super admin");
  const response = NextResponse.json({ ok: true }, { status: 201 });
  response.cookies.set(ACCESS_TOKEN_COOKIE, await issueToken(admin), accessTokenCookieOptions());
  return response;
});
