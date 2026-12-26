import { NextResponse } from "next/server";
import { requireSuperAdmin } from "@/lib/server/auth/session";
import { invalidateSettings } from "@/lib/server/catalog";
import { db } from "@/lib/server/db";
import { handler, parseBody } from "@/lib/server/http";
import { updateStoreSettingsSchema } from "@/lib/server/settings/schema";
import { getStoreSettingsForAdmin, updateStoreSettings } from "@/lib/server/settings/service";
import { recordAudit } from "@/lib/server/audit/service";

export const GET = handler(async () => {
  await requireSuperAdmin();
  return NextResponse.json(await getStoreSettingsForAdmin(db()));
});

export const PUT = handler(async (request: Request) => {
  const admin = await requireSuperAdmin();
  const settings = await updateStoreSettings(db(), await parseBody(request, updateStoreSettingsSchema));
  await recordAudit(db(), admin, "settings.update", "Changed the store settings");
  invalidateSettings();
  return NextResponse.json(settings);
});
