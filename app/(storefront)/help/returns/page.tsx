import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo/metadata";
import { PolicyPage } from "@/app/components/policy-page";

export const metadata: Metadata = pageMetadata({
  title: "Returns and exchanges",
  description: "How returns and exchanges work for watches bought at Doxa.",
  path: "/help/returns",
});
// Policy text is edited in Admin > Policies; read per request (the read is cached).
export const dynamic = "force-dynamic";

export default function ReturnsPolicyPage() {
  return <PolicyPage slug="RETURNS" eyebrow="Help · Returns" />;
}
