import type { Metadata } from "next";
import { privateArea } from "@/lib/seo/metadata";

// Nothing under /admin is for search engines (robots.txt also disallows it).
// Only metadata here: the auth gate stays in (protected)/layout.tsx, a
// sibling of login/ and setup/, so this must never redirect or fetch.
export const metadata: Metadata = {
  title: { default: "Admin", template: "%s | Doxa Admin" },
  robots: privateArea,
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return children;
}
