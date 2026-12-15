import { NextResponse } from "next/server";
import { createAdminUserSchema } from "@/lib/server/admin-user/schema";
import { createAdminUser } from "@/lib/server/admin-user/service";
import { requireSuperAdmin } from "@/lib/server/auth/session";
import { db } from "@/lib/server/db";
import { handler, parseBody } from "@/lib/server/http";

export const POST = handler(async (request: Request) => {
  await requireSuperAdmin();
  const admin = await createAdminUser(db(), await parseBody(request, createAdminUserSchema));
  return NextResponse.json(admin, { status: 201 });
});
