import { NextResponse } from "next/server";
import { updateAdminUserRoleSchema } from "@/lib/server/admin-user/schema";
import { removeAdminUser, updateAdminUserRole } from "@/lib/server/admin-user/service";
import { requireSuperAdmin } from "@/lib/server/auth/session";
import { db } from "@/lib/server/db";
import { handler, parseBody } from "@/lib/server/http";

export const PATCH = handler(
  async (request: Request, { params }: RouteContext<"/api/admin-user/[id]">) => {
    const currentAdmin = await requireSuperAdmin();
    const { id } = await params;
    const data = await parseBody(request, updateAdminUserRoleSchema);
    return NextResponse.json(await updateAdminUserRole(db(), id, currentAdmin.id, data));
  },
);

export const DELETE = handler(
  async (_request: Request, { params }: RouteContext<"/api/admin-user/[id]">) => {
    const currentAdmin = await requireSuperAdmin();
    const { id } = await params;
    await removeAdminUser(db(), id, currentAdmin.id);
    return new NextResponse(null, { status: 204 });
  },
);
