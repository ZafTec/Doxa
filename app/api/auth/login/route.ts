import { NextResponse } from "next/server";
import { passwordLoginSchema } from "@/lib/server/admin-user/schema";
import { ACCESS_TOKEN_COOKIE, accessTokenCookieOptions } from "@/lib/server/auth/cookie";
import { loginWithPassword } from "@/lib/server/auth/login";
import { issueToken } from "@/lib/server/auth/token";
import { db } from "@/lib/server/db";
import { handler, parseBody, tooManyRequests, unauthorized } from "@/lib/server/http";
import { recordAudit } from "@/lib/server/audit/service";

export const POST = handler(async (request: Request) => {
  const { email, password } = await parseBody(request, passwordLoginSchema);
  const result = await loginWithPassword(db(), email, password);

  if (!result.ok) {
    if (result.reason !== "locked") {
      const known = await db().adminUser.findUnique({ where: { email: email.trim().toLowerCase() } });
      if (known) await recordAudit(db(), known, "auth.failed", "Wrong password at sign-in");
    }
    if (result.reason === "locked") {
      throw tooManyRequests("Too many wrong passwords. Try again in 15 minutes.");
    }
    throw unauthorized("Wrong email or password");
  }

  await recordAudit(db(), result.admin, "auth.signin", "Signed in");
  const response = NextResponse.json({ ok: true });
  response.cookies.set(ACCESS_TOKEN_COOKIE, await issueToken(result.admin), accessTokenCookieOptions());
  return response;
});
