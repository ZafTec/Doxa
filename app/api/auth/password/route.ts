import { NextResponse } from "next/server";
import { changeOwnPasswordSchema } from "@/lib/server/admin-user/schema";
import { ACCESS_TOKEN_COOKIE, accessTokenCookieOptions } from "@/lib/server/auth/cookie";
import { hashPassword, verifyPassword } from "@/lib/server/auth/password";
import { requireAdmin } from "@/lib/server/auth/session";
import { issueToken } from "@/lib/server/auth/token";
import { db } from "@/lib/server/db";
import { badRequest, handler, parseBody } from "@/lib/server/http";
import { recordAudit } from "@/lib/server/audit/service";

/**
 * Change (or, for a Google-only admin, add) your own password. Other sessions
 * are signed out; this one gets a fresh cookie.
 */
export const POST = handler(async (request: Request) => {
  const admin = await requireAdmin();
  const { currentPassword, newPassword } = await parseBody(request, changeOwnPasswordSchema);

  if (admin.passwordHash) {
    if (!currentPassword || !(await verifyPassword(currentPassword, admin.passwordHash))) {
      throw badRequest("Current password is wrong");
    }
  }

  const changedAt = new Date(Math.floor(Date.now() / 1000) * 1000);
  await db().adminUser.update({
    where: { id: admin.id },
    data: { passwordHash: await hashPassword(newPassword), passwordChangedAt: changedAt },
  });

  await recordAudit(db(), admin, "auth.password", "Changed their password");
  const response = NextResponse.json({ ok: true });
  response.cookies.set(ACCESS_TOKEN_COOKIE, await issueToken(admin), accessTokenCookieOptions());
  return response;
});
