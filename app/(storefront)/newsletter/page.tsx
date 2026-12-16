import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo/metadata";
import { NewsletterPageView } from "./newsletter-view";

export const metadata: Metadata = pageMetadata({
  title: "Newsletter",
  description: "Sign up for the Doxa newsletter to hear about new watches and restocks first.",
  path: "/newsletter",
});

export default function NewsletterPage() {
  return <NewsletterPageView />;
}
