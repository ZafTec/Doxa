import { NextResponse } from "next/server";
import { updateAdminUserRoleSchema } from "@/lib/server/admin-user/schema";
import { removeAdminUser, updateAdminUserRole } from "@/lib/server/admin-user/service";
import { requireSuperAdmin } from "@/lib/server/auth/session";
import { db } from "@/lib/server/db";
import { handler, parseBody } from "@/lib/server/http";
import { recordAudit } from "@/lib/server/audit/service";

export const PATCH = handler(
  async (request: Request, { params }: RouteContext<"/api/admin-user/[id]">) => {
    const currentAdmin = await requireSuperAdmin();
    const { id } = await params;
    const data = await parseBody(request, updateAdminUserRoleSchema);
    const updated = await updateAdminUserRole(db(), id, currentAdmin.id, data);
    await recordAudit(db(), currentAdmin, "team.role", `Changed ${updated.email} to ${updated.role === "SUPER_ADMIN" ? "Super Admin" : "Editor"}`);
    return NextResponse.json(updated);
  },
);

export const DELETE = handler(
  async (_request: Request, { params }: RouteContext<"/api/admin-user/[id]">) => {
    const currentAdmin = await requireSuperAdmin();
    const { id } = await params;
    const target = await db().adminUser.findUnique({ where: { id }, select: { email: true } });
    await removeAdminUser(db(), id, currentAdmin.id);
    await recordAudit(db(), currentAdmin, "team.remove", `Removed ${target?.email ?? "an admin"} from the team`);
    return new NextResponse(null, { status: 204 });
  },
);
