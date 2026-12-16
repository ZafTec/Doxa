import type { Metadata } from "next";
import Link from "next/link";
import { pageMetadata } from "@/lib/seo/metadata";
import { Eyebrow } from "@/app/components/ui/eyebrow";
import { buttonVariants } from "@/app/components/ui/button";

export const metadata: Metadata = pageMetadata({
  title: "Newsletter",
  description: "Your Doxa newsletter sign-up.",
  path: "/newsletter/confirmed",
  noindex: true,
});

const copy = {
  confirmed: ["You're subscribed.", "Thanks for confirming. New arrivals and restocks will reach your inbox first."],
  already: ["You're already subscribed.", "This address is confirmed. Nothing else to do."],
  expired: ["That link has expired.", "Confirmation links last a week. Sign up again and we'll send a fresh one."],
  invalid: ["That link didn't work.", "It may have been used already. Sign up again if you're not getting our emails."],
} as const;

type SearchParams = Promise<{ state?: string }>;

export default async function NewsletterConfirmedPage({ searchParams }: { searchParams: SearchParams }) {
  const { state } = await searchParams;
  const key = state && state in copy ? (state as keyof typeof copy) : "invalid";
  const [title, body] = copy[key];
  const ok = key === "confirmed" || key === "already";
  return (
    <main className="mx-auto flex max-w-[480px] flex-col px-6 py-24 md:py-32">
      <Eyebrow className="mb-4">Newsletter</Eyebrow>
      <h1 className="mb-3 text-3xl font-semibold tracking-tight">{title}</h1>
      <p className="mb-8 text-sm leading-[1.55] text-muted-foreground">{body}</p>
      <Link href={ok ? "/" : "/newsletter"} className={buttonVariants({ size: "md" }) + " self-start"}>
        {ok ? "Browse watches" : "Sign up again"}
      </Link>
    </main>
  );
}
