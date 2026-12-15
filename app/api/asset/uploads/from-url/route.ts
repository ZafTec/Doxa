import { NextResponse } from "next/server";
import { assetService } from "@/lib/server/asset";
import { importAssetFromUrlSchema } from "@/lib/server/asset/schema";
import { requireEditor } from "@/lib/server/auth/session";
import { invalidateItems } from "@/lib/server/catalog";
import { handler, parseBody } from "@/lib/server/http";

// Fetching and re-uploading a 10 MB image can outlast the default limit.
export const maxDuration = 30;

export const POST = handler(async (request: Request) => {
  await requireEditor();
  const dto = await parseBody(request, importAssetFromUrlSchema);
  const asset = await assetService().importFromUrl(dto);
  invalidateItems();
  return NextResponse.json(asset, { status: 201 });
});
