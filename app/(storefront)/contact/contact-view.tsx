"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Eyebrow, eyebrowBaseClassName } from "@/app/components/ui/eyebrow";
import { Input, Select, Textarea } from "@/app/components/ui/input";
import { Button } from "@/app/components/ui/button";
import { NewsletterSignup } from "@/app/components/newsletter-signup";
import { storeClientApi, type NewsletterOutcome } from "@/lib/api/endpoints/store-client";
import { ApiError } from "@/lib/api/errors";
import { NEWSLETTER_CHECKBOX_CONSENT } from "@/lib/content/newsletter";

/** Common reasons people write in, so most messages arrive already sorted. */
const TOPICS = ["An order I placed", "A watch or availability", "Delivery", "Returns or warranty", "Something else"];

const SELF_SERVE = [
  { label: "Track an order", href: "/track-order", body: "Order number and phone is all you need." },
  { label: "Delivery", href: "/help/shipping", body: "Where we deliver, how long it takes, what it costs." },
  { label: "Returns", href: "/help/returns", body: "How returns and exchanges work." },
  { label: "FAQ", href: "/help/faq", body: "Quick answers to common questions." },
];

type Errors = Partial<Record<"name" | "email" | "subject" | "message", string>>;

export function ContactPageView({
  contactEmail,
  contactPhone,
  initialOrderNumber,
}: {
  contactEmail: string | null;
  contactPhone: string | null;
  initialOrderNumber: string;
}) {
  const [sent, setSent] = useState<{ newsletter: NewsletterOutcome | null } | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [subject, setSubject] = useState(initialOrderNumber ? TOPICS[0] : "");

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const values = {
      name: String(form.get("name") ?? "").trim(),
      email: String(form.get("email") ?? "").trim(),
      subject: String(form.get("subject") ?? "").trim(),
      orderNumber: String(form.get("orderNumber") ?? "").trim(),
      message: String(form.get("message") ?? "").trim(),
      newsletterOptIn: form.get("newsletterOptIn") === "on",
      website: String(form.get("website") ?? ""),
    };
    const found: Errors = {};
    if (!values.name) found.name = "Enter your name";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) found.email = "Enter a valid email address";
    if (!values.subject) found.subject = "Choose what it's about";
    if (values.message.length < 10) found.message = "Write a little more so we can help";
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setPending(true);
    setError(null);
    try {
      const res = await storeClientApi.contact({
        ...values,
        orderNumber: values.orderNumber || undefined,
        website: values.website || undefined,
      });
      setSent({ newsletter: res.newsletter });
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError(ApiError.fromUnknown(err).message);
    } finally {
      setPending(false);
    }
  }

  const label = (text: string, hint?: string) => (
    <span className={eyebrowBaseClassName + " block text-muted-foreground"}>
      {text}
      {hint && <span className="ml-2 normal-case tracking-normal">{` ${hint}`}</span>}
    </span>
  );
  const fieldError = (key: keyof Errors) =>
    errors[key] ? <span className="block text-xs font-medium underline decoration-2 underline-offset-2">{errors[key]}</span> : null;

  return (
    <div className="mx-auto grid max-w-[1080px] gap-16 px-6 py-20 md:px-12 lg:grid-cols-[1fr_340px]">
      <section>
        <Eyebrow className="mb-3">Contact</Eyebrow>
        <h1 className="mb-3 text-3xl font-semibold tracking-tight">Get in touch.</h1>
        <p className="mb-10 max-w-[520px] text-sm leading-[1.55] text-muted-foreground">
          Questions about a watch, an order or delivery? Send a message and we&rsquo;ll reply by email, usually within
          one working day.
        </p>

        {sent ? (
          <div role="status" className="space-y-4 border border-border bg-muted px-6 py-6 text-sm">
            <p className="text-base font-medium">Thanks, your message is in.</p>
            <p className="text-muted-foreground">
              We&rsquo;ll reply to the email you gave. If it&rsquo;s about an order, keep your order number handy.
            </p>
            {sent.newsletter === "confirm_email" && (
              <p className="text-muted-foreground">Check your inbox to confirm your newsletter sign-up.</p>
            )}
            {sent.newsletter === "subscribed" && <p className="text-muted-foreground">You&rsquo;re also on the newsletter.</p>}
            <Link href="/" className="inline-block underline underline-offset-4">
              Back to the shop
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="max-w-[560px] space-y-6">
            {error && (
              <p role="alert" className="border border-border bg-muted px-4 py-3 text-sm">
                {error}
              </p>
            )}
            <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
            <div className="grid gap-6 sm:grid-cols-2">
              <label className="block space-y-2">
                {label("Name")}
                <Input name="name" autoComplete="name" placeholder="Your name" maxLength={120} />
                {fieldError("name")}
              </label>
              <label className="block space-y-2">
                {label("Email")}
                <Input name="email" type="email" autoComplete="email" placeholder="you@example.com" maxLength={320} />
                {fieldError("email")}
              </label>
            </div>
            <div className="grid gap-6 sm:grid-cols-2">
              <label className="block space-y-2">
                {label("What's it about?")}
                <Select name="subject" value={subject} onChange={(e) => setSubject(e.target.value)}>
                  <option value="" disabled>
                    Choose a topic
                  </option>
                  {TOPICS.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </Select>
                {fieldError("subject")}
              </label>
              <label className="block space-y-2">
                {label("Order number", "(optional)")}
                <Input
                  name="orderNumber"
                  defaultValue={initialOrderNumber}
                  placeholder="DX-7K3F9Q"
                  maxLength={20}
                  autoCapitalize="characters"
                />
              </label>
            </div>
            <label className="block space-y-2">
              {label("Message")}
              <Textarea name="message" rows={6} className="min-h-36" maxLength={5000} />
              {fieldError("message")}
            </label>
            <label className="flex cursor-pointer items-start gap-3 text-sm">
              <input type="checkbox" name="newsletterOptIn" className="mt-1 size-4 shrink-0 accent-[var(--accent)]" />
              <span className="text-muted-foreground">{NEWSLETTER_CHECKBOX_CONSENT}</span>
            </label>
            <Button type="submit" disabled={pending} className="w-full sm:w-auto">
              {pending ? "Sending…" : "Send message"}
            </Button>
            <p className="text-xs text-muted-foreground">
              We use your details only to answer this message. See our{" "}
              <Link href="/legal/privacy" className="underline underline-offset-4">
                privacy policy
              </Link>
              .
            </p>
          </form>
        )}
      </section>

      <aside className="space-y-10 lg:pt-14">
        {(contactEmail || contactPhone) && (
          <div className="space-y-3">
            <Eyebrow as="h2">Reach us directly</Eyebrow>
            <ul className="space-y-1 text-sm">
              {contactPhone && (
                <li>
                  <a href={`tel:${contactPhone.replace(/\s+/g, "")}`} className="underline-offset-4 hover:underline">
                    {contactPhone}
                  </a>
                </li>
              )}
              {contactEmail && (
                <li>
                  <a href={`mailto:${contactEmail}`} className="underline-offset-4 hover:underline">
                    {contactEmail}
                  </a>
                </li>
              )}
            </ul>
          </div>
        )}

        <div className="space-y-3">
          <Eyebrow as="h2">Quick answers</Eyebrow>
          <ul className="divide-y divide-border border-y border-border">
            {SELF_SERVE.map((s) => (
              <li key={s.href}>
                <Link href={s.href} className="group block py-3">
                  <span className="block text-sm font-medium group-hover:underline group-hover:underline-offset-4">{s.label}</span>
                  <span className="text-xs text-muted-foreground">{s.body}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-3 border border-border p-6">
          <Eyebrow as="h2">Newsletter</Eyebrow>
          <p className="text-sm">New watches and restocks, before they sell out.</p>
          <NewsletterSignup source="CONTACT_PAGE" compact />
        </div>
      </aside>
    </div>
  );
}
