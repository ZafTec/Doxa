import Link from "next/link";
import { Eyebrow } from "@/app/components/ui/eyebrow";
import { NewsletterSignup } from "@/app/components/newsletter-signup";

const promises = [
  "New arrivals and restocks before they sell out",
  "Occasional offers, never a flood: about twice a month",
  "One click to unsubscribe, in every email",
];

export function NewsletterPageView() {
  return (
    <main className="mx-auto flex max-w-[520px] flex-col px-6 py-24 md:py-32">
      <Eyebrow className="mb-4">Newsletter</Eyebrow>
      <h1 className="mb-3 text-3xl font-semibold tracking-tight">Hear about new watches first.</h1>
      <p className="mb-8 text-sm leading-[1.55] text-muted-foreground">
        Doxa adds watches in small numbers. The newsletter is how you hear about them before they&rsquo;re gone.
      </p>
      <ul className="mb-10 space-y-2 text-sm">
        {promises.map((p) => (
          <li key={p} className="flex gap-3">
            <span aria-hidden className="mt-2 size-1.5 shrink-0 bg-foreground" />
            {p}
          </li>
        ))}
      </ul>
      <NewsletterSignup source="NEWSLETTER_PAGE" />
      <p className="mt-10 text-xs text-muted-foreground">
        Already subscribed and want out?{" "}
        <Link href="/newsletter/unsubscribe" className="underline underline-offset-4 hover:text-foreground">
          Unsubscribe here
        </Link>
        .
      </p>
    </main>
  );
}
