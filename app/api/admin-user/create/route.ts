import { NextResponse } from "next/server";
import { createAdminUserSchema } from "@/lib/server/admin-user/schema";
import { createAdminUser } from "@/lib/server/admin-user/service";
import { requireSuperAdmin } from "@/lib/server/auth/session";
import { db } from "@/lib/server/db";
import { handler, parseBody } from "@/lib/server/http";
import { recordAudit } from "@/lib/server/audit/service";

export const POST = handler(async (request: Request) => {
  const me = await requireSuperAdmin();
  const admin = await createAdminUser(db(), await parseBody(request, createAdminUserSchema));
  await recordAudit(db(), me, "team.add", `Added ${admin.email} to the team`);
  return NextResponse.json(admin, { status: 201 });
});
