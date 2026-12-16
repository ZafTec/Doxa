import { NextResponse } from "next/server";
import { db } from "@/lib/server/db";
import { confirmSubscription } from "@/lib/server/newsletter/service";

/** The link in the double opt-in email. Confirms, then shows the result page. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const token = url.searchParams.get("token")?.slice(0, 100) ?? "";
  const state = token ? await confirmSubscription(db(), token) : "invalid";
  return NextResponse.redirect(new URL(`/newsletter/confirmed?state=${state}`, url.origin), 303);
}
