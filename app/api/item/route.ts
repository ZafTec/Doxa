import { NextResponse } from "next/server";
import { db } from "@/lib/server/db";
import { handler, parseQuery } from "@/lib/server/http";
import { getItemQuerySchema } from "@/lib/server/item/schema";
import { listItems } from "@/lib/server/item/service";

export const GET = handler(async (request: Request) => {
  const query = parseQuery(request, getItemQuerySchema);
  return NextResponse.json(await listItems(db(), query));
});
