import { NextResponse } from "next/server";
import { assetService } from "@/lib/server/asset";
import { completeAssetUploadSchema } from "@/lib/server/asset/schema";
import { requireEditor } from "@/lib/server/auth/session";
import { invalidateItems } from "@/lib/server/catalog";
import { handler, parseBody } from "@/lib/server/http";

export const POST = handler(async (request: Request) => {
  await requireEditor();
  const dto = await parseBody(request, completeAssetUploadSchema);
  const asset = await assetService().completeUpload(dto);
  invalidateItems();
  return NextResponse.json(asset, { status: 201 });
});
