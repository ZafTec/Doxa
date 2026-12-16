import { NextResponse } from "next/server";
import { requireSuperAdmin } from "@/lib/server/auth/session";
import { db } from "@/lib/server/db";
import { handler } from "@/lib/server/http";
import { deleteSubscriber } from "@/lib/server/newsletter/service";

/** Removes a subscriber and their consent record entirely (e.g. a deletion request). */
export const DELETE = handler(
  async (_request: Request, { params }: RouteContext<"/api/admin/subscribers/[id]">) => {
    await requireSuperAdmin();
    const { id } = await params;
    await deleteSubscriber(db(), id);
    return NextResponse.json({ ok: true });
  },
);
