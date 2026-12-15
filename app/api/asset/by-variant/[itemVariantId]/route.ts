import { NextResponse } from "next/server";
import { assetService } from "@/lib/server/asset";
import { requireEditor } from "@/lib/server/auth/session";
import { handler } from "@/lib/server/http";

export const GET = handler(
  async (
    _request: Request,
    { params }: RouteContext<"/api/asset/by-variant/[itemVariantId]">,
  ) => {
    await requireEditor();
    const { itemVariantId } = await params;
    return NextResponse.json(await assetService().listAssetsForVariant(itemVariantId));
  },
);
