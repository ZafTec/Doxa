import { NextResponse, type NextRequest } from "next/server";
import { OAUTH_STATE_COOKIE, oauthStateCookieOptions } from "@/lib/server/auth/cookie";
import { googleAuthorizeUrl } from "@/lib/server/auth/google";
import { handler } from "@/lib/server/http";

/** Starts Google sign-in. A random `state` cookie guards the callback against CSRF. */
export const GET = handler(async (request: NextRequest) => {
  const state = crypto.randomUUID();
  const response = NextResponse.redirect(googleAuthorizeUrl(request.nextUrl.origin, state));
  response.cookies.set(OAUTH_STATE_COOKIE, state, oauthStateCookieOptions());
  return response;
});
