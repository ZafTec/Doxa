import { NextResponse } from "next/server";
import { setAdminPasswordSchema } from "@/lib/server/admin-user/schema";
import { setAdminPassword } from "@/lib/server/admin-user/service";
import { requireSuperAdmin } from "@/lib/server/auth/session";
import { db } from "@/lib/server/db";
import { handler, parseBody } from "@/lib/server/http";
import { recordAudit } from "@/lib/server/audit/service";

export const PUT = handler(
  async (request: Request, { params }: RouteContext<"/api/admin-user/[id]/password">) => {
    const currentAdmin = await requireSuperAdmin();
    const { id } = await params;
    const { password } = await parseBody(request, setAdminPasswordSchema);
    const updated = await setAdminPassword(db(), id, currentAdmin.id, password);
    await recordAudit(db(), currentAdmin, "team.password", `Reset the password for ${updated.email}`);
    return NextResponse.json(updated);
  },
);
