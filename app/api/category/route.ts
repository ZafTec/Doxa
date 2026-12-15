import { NextResponse } from "next/server";
import { listCategories } from "@/lib/server/category/service";
import { db } from "@/lib/server/db";
import { handler } from "@/lib/server/http";

export const GET = handler(async () => NextResponse.json(await listCategories(db())));
