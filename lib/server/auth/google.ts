import { requiredEnv } from "@/lib/server/env";

const AUTHORIZE_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const USERINFO_URL = "https://openidconnect.googleapis.com/v1/userinfo";

export type GoogleProfile = {
  googleId: string;
  email: string;
  name?: string;
};

/**
 * The redirect URI registered on the Google OAuth client. Defaults to this
 * app's own callback route, so a Vercel deployment only needs
 * GOOGLE_CALLBACK_URL when the public domain differs from the request origin.
 */
export function googleCallbackUrl(origin: string): string {
  return process.env.GOOGLE_CALLBACK_URL ?? `${origin}/api/auth/google/callback`;
}

export function googleAuthorizeUrl(origin: string, state: string): string {
  const params = new URLSearchParams({
    client_id: requiredEnv("GOOGLE_CLIENT_ID"),
    redirect_uri: googleCallbackUrl(origin),
    response_type: "code",
    scope: "openid email profile",
    state,
    prompt: "select_account",
  });
  return `${AUTHORIZE_URL}?${params.toString()}`;
}

/** Exchanges the callback's authorization code and reads the verified Google profile. */
export async function fetchGoogleProfile(code: string, origin: string): Promise<GoogleProfile | null> {
  const tokenResponse = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: requiredEnv("GOOGLE_CLIENT_ID"),
      client_secret: requiredEnv("GOOGLE_CLIENT_SECRET"),
      redirect_uri: googleCallbackUrl(origin),
      grant_type: "authorization_code",
    }),
  });
  if (!tokenResponse.ok) return null;

  const { access_token: accessToken } = (await tokenResponse.json()) as { access_token?: string };
  if (!accessToken) return null;

  const profileResponse = await fetch(USERINFO_URL, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!profileResponse.ok) return null;

  const profile = (await profileResponse.json()) as {
    sub?: string;
    email?: string;
    email_verified?: boolean;
    name?: string;
  };
  if (!profile.sub || !profile.email || profile.email_verified === false) return null;

  return { googleId: profile.sub, email: profile.email, name: profile.name };
}
