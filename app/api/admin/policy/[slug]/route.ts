import { NextResponse } from "next/server";
import { policySlugFromParam } from "@/lib/content/policies";
import { requireSuperAdmin } from "@/lib/server/auth/session";
import { invalidatePolicies } from "@/lib/server/catalog";
import { db } from "@/lib/server/db";
import { handler, notFound, parseBody } from "@/lib/server/http";
import { updatePolicySchema } from "@/lib/server/policy/schema";
import { getPolicy, resetPolicy, updatePolicy } from "@/lib/server/policy/service";
import { recordAudit } from "@/lib/server/audit/service";

function slugOrThrow(param: string) {
  const slug = policySlugFromParam(param);
  if (!slug) throw notFound("Policy not found");
  return slug;
}

export const GET = handler(async (_request: Request, { params }: RouteContext<"/api/admin/policy/[slug]">) => {
  await requireSuperAdmin();
  return NextResponse.json(await getPolicy(db(), slugOrThrow((await params).slug)));
});

export const PUT = handler(async (request: Request, { params }: RouteContext<"/api/admin/policy/[slug]">) => {
  const admin = await requireSuperAdmin();
  const slug = slugOrThrow((await params).slug);
  const policy = await updatePolicy(db(), slug, await parseBody(request, updatePolicySchema), admin.name ?? admin.email);
  await recordAudit(db(), admin, "policy.update", `Edited the ${slug.toLowerCase()} policy`);
  invalidatePolicies();
  return NextResponse.json(policy);
});

/** Back to the built-in draft text. */
export const DELETE = handler(async (_request: Request, { params }: RouteContext<"/api/admin/policy/[slug]">) => {
  const admin = await requireSuperAdmin();
  const policy = await resetPolicy(db(), slugOrThrow((await params).slug));
  await recordAudit(db(), admin, "policy.reset", "Reset a policy to the built-in text");
  invalidatePolicies();
  return NextResponse.json(policy);
});
