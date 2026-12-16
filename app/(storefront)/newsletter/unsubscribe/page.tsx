import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo/metadata";
import { UnsubscribeView } from "./unsubscribe-view";

export const metadata: Metadata = pageMetadata({
  title: "Unsubscribe",
  description: "Stop Doxa newsletter emails.",
  path: "/newsletter/unsubscribe",
  noindex: true,
});

type SearchParams = Promise<{ token?: string | string[] }>;

export default async function UnsubscribePage({ searchParams }: { searchParams: SearchParams }) {
  const { token } = await searchParams;
  return <UnsubscribeView token={typeof token === "string" ? token.slice(0, 100) : null} />;
}
