import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/server/auth/session";
import { handler } from "@/lib/server/http";

export const GET = handler(async () => {
  const admin = await requireAdmin();
  return NextResponse.json({ id: admin.id, email: admin.email, name: admin.name, role: admin.role });
});
