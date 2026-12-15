import type { PolicySlug } from "@/lib/content/policies";
import { cachedPolicy, cachedStoreSettings } from "@/lib/server/catalog";
import { fillPolicyTokens } from "@/lib/util/policy-text";
import { Eyebrow } from "./ui/eyebrow";
import { PolicyBody } from "./policy-body";

const dateFormat = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Addis_Ababa" });

/**
 * A policy page: text from Admin > Policies (or the built-in draft), with
 * store facts filled in. Drafts say so plainly at the top.
 */
export async function PolicyPage({
  slug,
  eyebrow,
  children,
}: {
  slug: PolicySlug;
  eyebrow: string;
  /** Live facts shown above the policy text (e.g. today's delivery fee). */
  children?: React.ReactNode;
}) {
  const [policy, settings] = await Promise.all([cachedPolicy(slug), cachedStoreSettings()]);
  const body = fillPolicyTokens(policy.body, settings);

  return (
    <main className="mx-auto w-full max-w-[720px] px-6 py-20 md:px-12">
      <Eyebrow className="mb-3">{eyebrow}</Eyebrow>
      <h1 className="mb-2 text-3xl font-semibold tracking-tight">{policy.title}</h1>
      <p className="mb-10 text-xs text-muted-foreground">
        {policy.isDraft ? "Draft: this policy is still being finalized and may change before launch." : null}
        {policy.isDraft && policy.updatedAt ? " " : null}
        {policy.updatedAt ? `Last updated ${dateFormat.format(new Date(policy.updatedAt))}.` : null}
      </p>
      {children && <div className="mb-12">{children}</div>}
      <PolicyBody source={body} />
    </main>
  );
}
