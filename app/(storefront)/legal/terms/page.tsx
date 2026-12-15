import type { Metadata } from "next";
import { PolicyPage } from "@/app/components/policy-page";

export const metadata: Metadata = { title: "Terms of service" };
// Policy text is edited in Admin > Policies; read per request (the read is cached).
export const dynamic = "force-dynamic";

export default function TermsPolicyPage() {
  return <PolicyPage slug="TERMS" eyebrow="Legal" />;
}
