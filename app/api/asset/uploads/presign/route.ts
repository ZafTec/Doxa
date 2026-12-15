import { NextResponse } from "next/server";
import { assetService } from "@/lib/server/asset";
import { presignAssetUploadSchema } from "@/lib/server/asset/schema";
import { requireEditor } from "@/lib/server/auth/session";
import { handler, parseBody } from "@/lib/server/http";

export const POST = handler(async (request: Request) => {
  await requireEditor();
  const dto = await parseBody(request, presignAssetUploadSchema);
  return NextResponse.json(await assetService().presignUpload(dto), { status: 201 });
});
