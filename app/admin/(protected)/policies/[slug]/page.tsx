import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { authApi } from "@/lib/api/endpoints/auth";
import { storeAdminApi } from "@/lib/api/endpoints/store-admin";
import { POLICY_PATHS, policySlugFromParam } from "@/lib/content/policies";
import { eyebrowBaseClassName } from "@/app/components/ui/eyebrow";
import { PolicyForm } from "./policy-form";
import { textLinkClassName } from "@/app/components/ui/text-link";

export default async function AdminPolicyEditPage({ params }: { params: Promise<{ slug: string }> }) {
  const admin = await authApi.me();
  if (admin.role !== "SUPER_ADMIN") redirect("/admin");
  const slug = policySlugFromParam((await params).slug);
  if (!slug) notFound();
  const policy = await storeAdminApi.policy(slug);

  return (
    <div className="max-w-3xl space-y-6">
      <Link href="/admin/policies" className={eyebrowBaseClassName + " text-muted-foreground hover:text-foreground"}>
        ← Policies
      </Link>
      <div>
        <h1 className="mb-1 text-2xl font-semibold tracking-tight">{policy.title}</h1>
        <p className="text-sm text-muted-foreground">
          Shown at{" "}
          <a href={POLICY_PATHS[slug]} target="_blank" className={textLinkClassName}>
            {POLICY_PATHS[slug]}
          </a>
          . Write <code>## Heading</code>, <code>- list item</code>, <code>**bold**</code> and{" "}
          <code>[link text](/contact)</code>. <code>{"{{deliveryArea}}"}</code> and <code>{"{{contact}}"}</code> are
          filled in from Store settings.
        </p>
      </div>
      <PolicyForm policy={policy} />
    </div>
  );
}
