import { NextResponse, type NextRequest } from "next/server";
import {
  ACCESS_TOKEN_COOKIE,
  OAUTH_STATE_COOKIE,
  accessTokenCookieOptions,
  oauthStateCookieOptions,
} from "@/lib/server/auth/cookie";
import { fetchGoogleProfile } from "@/lib/server/auth/google";
import { validateGoogleAdmin } from "@/lib/server/auth/service";
import { issueToken } from "@/lib/server/auth/token";
import { db } from "@/lib/server/db";
import { recordAudit } from "@/lib/server/audit/service";

export async function GET(request: NextRequest) {
  const { origin, searchParams } = request.nextUrl;
  const fail = (reason: string) => {
    const response = NextResponse.redirect(new URL(`/admin/login?error=${reason}`, origin));
    response.cookies.set(OAUTH_STATE_COOKIE, "", { ...oauthStateCookieOptions(), maxAge: 0 });
    return response;
  };

  const code = searchParams.get("code");
  const state = searchParams.get("state");
  const expectedState = request.cookies.get(OAUTH_STATE_COOKIE)?.value;
  if (!code || !state || !expectedState || state !== expectedState) {
    return fail("sign_in_failed");
  }

  try {
    const profile = await fetchGoogleProfile(code, origin);
    if (!profile) return fail("sign_in_failed");

    const admin = await validateGoogleAdmin(db(), profile);
    if (!admin) return fail("not_authorized");

    await recordAudit(db(), admin, "auth.signin", "Signed in with Google");
    const response = NextResponse.redirect(new URL("/admin", origin));
    response.cookies.set(ACCESS_TOKEN_COOKIE, await issueToken(admin), accessTokenCookieOptions());
    response.cookies.set(OAUTH_STATE_COOKIE, "", { ...oauthStateCookieOptions(), maxAge: 0 });
    return response;
  } catch (err) {
    console.error(err);
    return fail("sign_in_failed");
  }
}
