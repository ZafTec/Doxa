import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo/metadata";
import { ContactPageView } from "./contact-view";

export const metadata: Metadata = pageMetadata({
  title: "Contact",
  description: "Questions about a watch, an order or delivery? Send Doxa a message and the team will get back to you.",
  path: "/contact",
});

export default function ContactPage() {
  return <ContactPageView />;
}
