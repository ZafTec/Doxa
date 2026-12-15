import Link from "next/link";
import { redirect } from "next/navigation";
import { authApi } from "@/lib/api/endpoints/auth";
import { storeAdminApi } from "@/lib/api/endpoints/store-admin";
import { POLICY_PATHS } from "@/lib/content/policies";
import { badgeVariants } from "@/app/components/ui/badge";
import { cardClassName } from "@/app/components/ui/card";

const date = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Addis_Ababa" });

export default async function AdminPoliciesPage() {
  const admin = await authApi.me();
  if (admin.role !== "SUPER_ADMIN") redirect("/admin");
  const policies = await storeAdminApi.policies();

  return (
    <div className="max-w-2xl space-y-8">
      <div>
        <h1 className="mb-1 text-2xl font-semibold tracking-tight">Policies</h1>
        <p className="text-sm text-muted-foreground">
          The text behind the Returns, Delivery, Terms and Privacy pages. Each starts as a draft written for an
          Addis Ababa watch store; shoppers see a Draft note until you publish it. Have it checked before you rely on it.
        </p>
      </div>
      <ul className="space-y-3">
        {policies.map((p) => (
          <li key={p.slug}>
            <Link href={`/admin/policies/${p.slug.toLowerCase()}`} className={cardClassName + " flex items-center justify-between gap-4 transition-colors hover:bg-muted"}>
              <span>
                <span className="block font-medium">{p.title}</span>
                <span className="block text-xs text-muted-foreground">
                  {POLICY_PATHS[p.slug]} ·{" "}
                  {p.isDefault ? "Built-in draft, not edited yet" : `Edited ${date.format(new Date(p.updatedAt!))}${p.updatedBy ? ` by ${p.updatedBy}` : ""}`}
                </span>
              </span>
              <span className={badgeVariants({ variant: p.isDraft ? "outline" : "solid" })}>{p.isDraft ? "Draft" : "Published"}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
