import { NextResponse } from "next/server";
import { listAdminUsers } from "@/lib/server/admin-user/service";
import { requireSuperAdmin } from "@/lib/server/auth/session";
import { db } from "@/lib/server/db";
import { handler } from "@/lib/server/http";

export const GET = handler(async () => {
  await requireSuperAdmin();
  return NextResponse.json(await listAdminUsers(db()));
});
