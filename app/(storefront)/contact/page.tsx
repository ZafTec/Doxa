import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo/metadata";
import { cachedStoreSettings } from "@/lib/server/catalog";
import { ContactPageView } from "./contact-view";

export const metadata: Metadata = pageMetadata({
  title: "Contact",
  description: "Questions about a watch, an order or delivery? Send Doxa a message and the team will get back to you.",
  path: "/contact",
});

type SearchParams = Promise<{ order?: string | string[] }>;

export default async function ContactPage({ searchParams }: { searchParams: SearchParams }) {
  const [{ order }, settings] = await Promise.all([searchParams, cachedStoreSettings().catch(() => null)]);
  return (
    <ContactPageView
      contactEmail={settings?.contactEmail ?? null}
      contactPhone={settings?.contactPhone ?? null}
      initialOrderNumber={typeof order === "string" ? order.slice(0, 20).toUpperCase() : ""}
    />
  );
}
