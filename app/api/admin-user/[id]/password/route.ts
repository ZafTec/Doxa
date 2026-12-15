import { NextResponse } from "next/server";
import { setAdminPasswordSchema } from "@/lib/server/admin-user/schema";
import { setAdminPassword } from "@/lib/server/admin-user/service";
import { requireSuperAdmin } from "@/lib/server/auth/session";
import { db } from "@/lib/server/db";
import { handler, parseBody } from "@/lib/server/http";

export const PUT = handler(
  async (request: Request, { params }: RouteContext<"/api/admin-user/[id]/password">) => {
    const currentAdmin = await requireSuperAdmin();
    const { id } = await params;
    const { password } = await parseBody(request, setAdminPasswordSchema);
    return NextResponse.json(await setAdminPassword(db(), id, currentAdmin.id, password));
  },
);
