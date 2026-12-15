export const ACCESS_TOKEN_COOKIE = "access_token";
export const OAUTH_STATE_COOKIE = "oauth_state";

export function sessionDays(): number {
  const days = Number(process.env.JWT_EXPIRES_IN_DAYS ?? 7);
  return Number.isFinite(days) && days > 0 ? days : 7;
}

export function accessTokenCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    maxAge: sessionDays() * 24 * 60 * 60,
    path: "/",
  };
}

/** Short-lived cookie that ties the Google callback to the browser that started it. */
export function oauthStateCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    maxAge: 10 * 60,
    path: "/api/auth/google",
  };
}
