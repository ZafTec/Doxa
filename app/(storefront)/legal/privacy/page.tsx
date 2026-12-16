import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo/metadata";
import { PolicyPage } from "@/app/components/policy-page";

export const metadata: Metadata = pageMetadata({
  title: "Privacy policy",
  description: "How Doxa collects, uses and protects the information you share when you shop.",
  path: "/legal/privacy",
});
// Policy text is edited in Admin > Policies; read per request (the read is cached).
export const dynamic = "force-dynamic";

export default function PrivacyPolicyPage() {
  return <PolicyPage slug="PRIVACY" eyebrow="Legal" />;
}
