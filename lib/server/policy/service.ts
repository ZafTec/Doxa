import type { PrismaClient } from "@/prisma/generated/client";
import { DEFAULT_POLICIES, POLICY_SLUGS, type PolicySlug } from "@/lib/content/policies";
import type { UpdatePolicyDto } from "./schema";

type Db = Pick<PrismaClient, "policyPage">;

export type PolicyDto = {
  slug: PolicySlug;
  title: string;
  body: string;
  isDraft: boolean;
  /** True when nobody has saved this page yet and the built-in draft is shown. */
  isDefault: boolean;
  updatedAt: string | null;
  updatedBy: string | null;
};

function defaultPolicy(slug: PolicySlug): PolicyDto {
  return { slug, ...DEFAULT_POLICIES[slug], isDraft: true, isDefault: true, updatedAt: null, updatedBy: null };
}

export async function getPolicy(prisma: Db, slug: PolicySlug): Promise<PolicyDto> {
  const row = await prisma.policyPage.findUnique({ where: { slug } });
  if (!row) return defaultPolicy(slug);
  return {
    slug,
    title: row.title,
    body: row.body,
    isDraft: row.isDraft,
    isDefault: false,
    updatedAt: row.updatedAt.toISOString(),
    updatedBy: row.updatedBy,
  };
}

export async function listPolicies(prisma: Db): Promise<PolicyDto[]> {
  return Promise.all(POLICY_SLUGS.map((slug) => getPolicy(prisma, slug)));
}

export async function updatePolicy(
  prisma: Db,
  slug: PolicySlug,
  data: UpdatePolicyDto,
  actor: string,
): Promise<PolicyDto> {
  await prisma.policyPage.upsert({
    where: { slug },
    update: { ...data, updatedBy: actor },
    create: { slug, ...data, updatedBy: actor },
  });
  return getPolicy(prisma, slug);
}

/** Drops the saved version so the built-in draft shows again. */
export async function resetPolicy(prisma: Db, slug: PolicySlug): Promise<PolicyDto> {
  await prisma.policyPage.deleteMany({ where: { slug } });
  return getPolicy(prisma, slug);
}
