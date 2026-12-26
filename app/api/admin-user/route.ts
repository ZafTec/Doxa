import { NextResponse } from "next/server";
import { listAdminUsers } from "@/lib/server/admin-user/service";
import { requireEditor } from "@/lib/server/auth/session";
import { db } from "@/lib/server/db";
import { handler } from "@/lib/server/http";

export const GET = handler(async () => {
  const admin = await requireEditor();
  return NextResponse.json(await listAdminUsers(db(), admin.role));
});
