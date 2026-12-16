import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo/metadata";
import { PlaceholderPage } from "@/app/components/ui/placeholder-page";

export const metadata: Metadata = pageMetadata({
  title: "Our story",
  description: "Doxa is a new watch shop in Addis Ababa built on honest prices and plain-language specs.",
  path: "/about",
});

// Backend contract for this page: AboutContent from lib/content/types.ts
// (hero copy + manufacture sections). Write it from real facts only.

export default function AboutPage() {
  return (
    <PlaceholderPage
      eyebrow="Our story"
      title="Our story is still being written."
      body="Doxa is a new watch shop in Addis Ababa built on honest prices and plain-language specs. The full story is on its way."
      cta={{ label: "Explore the collection", href: "/" }}
    />
  );
}
