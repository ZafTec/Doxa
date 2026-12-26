import { NextResponse } from "next/server";
import { z } from "zod";
import { requireEditor } from "@/lib/server/auth/session";
import { db } from "@/lib/server/db";
import { handler, parseBody } from "@/lib/server/http";
import { setMessageStatus } from "@/lib/server/inbox/service";
import { MESSAGE_STATUSES } from "@/lib/content/messages";
import { recordAudit } from "@/lib/server/audit/service";

export const PATCH = handler(
  async (request: Request, { params }: RouteContext<"/api/admin/message/[id]">) => {
    const admin = await requireEditor();
    const { id } = await params;
    const { status } = await parseBody(request, z.object({ status: z.enum(MESSAGE_STATUSES) }));
    await setMessageStatus(db(), id, status, admin.email);
    await recordAudit(db(), admin, "message.status", `Marked a customer message ${status.toLowerCase()}`);
    return NextResponse.json({ ok: true });
  },
);
