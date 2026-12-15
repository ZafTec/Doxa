import { NextResponse } from "next/server";
import { db } from "@/lib/server/db";
import { handler } from "@/lib/server/http";
import { getItemDetails } from "@/lib/server/item/service";

export const GET = handler(
  async (_request: Request, { params }: RouteContext<"/api/item/[id]">) => {
    const { id } = await params;
    return NextResponse.json(await getItemDetails(db(), id));
  },
);
