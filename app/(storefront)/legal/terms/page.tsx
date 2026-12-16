import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo/metadata";
import { PolicyPage } from "@/app/components/policy-page";

export const metadata: Metadata = pageMetadata({
  title: "Terms of service",
  description: "The terms that apply when you browse and buy at Doxa.",
  path: "/legal/terms",
});
// Policy text is edited in Admin > Policies; read per request (the read is cached).
export const dynamic = "force-dynamic";

export default function TermsPolicyPage() {
  return <PolicyPage slug="TERMS" eyebrow="Legal" />;
}
