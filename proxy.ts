import { NextResponse, type NextRequest } from "next/server";

/**
 * Defense-in-depth only: redirects when the access_token cookie is simply
 * absent. This does NOT verify the JWT signature or role - that happens
 * server-side in `app/admin/(protected)/layout.tsx`, which re-reads the admin
 * from the database on every request.
 */
export function proxy(request: NextRequest) {
  const hasSession = request.cookies.has("access_token");
  if (!hasSession) {
    const loginUrl = new URL("/admin/login", request.url);
    return NextResponse.redirect(loginUrl);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin", "/admin/((?!login|setup).*)"],
};
