import { NextResponse } from "next/server";
import { z } from "zod";
import { requireEditor } from "@/lib/server/auth/session";
import { db } from "@/lib/server/db";
import { handler, parseBody } from "@/lib/server/http";
import { setMessageHandled } from "@/lib/server/inbox/service";

export const PATCH = handler(
  async (request: Request, { params }: RouteContext<"/api/admin/message/[id]">) => {
    await requireEditor();
    const { id } = await params;
    const { handled } = await parseBody(request, z.object({ handled: z.boolean() }));
    await setMessageHandled(db(), id, handled);
    return NextResponse.json({ ok: true });
  },
);
