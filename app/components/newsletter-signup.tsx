"use client";

import Link from "next/link";
import { useId, useState, type FormEvent } from "react";
import { Input } from "@/app/components/ui/input";
import { Button } from "@/app/components/ui/button";
import { storeClientApi, type NewsletterOutcome } from "@/lib/api/endpoints/store-client";
import { ApiError } from "@/lib/api/errors";
import { NEWSLETTER_FORM_CONSENT } from "@/lib/content/newsletter";
import { FieldError } from "@/app/components/ui/form-feedback";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * The one newsletter form, used in the footer, on /newsletter and on the
 * contact page. Submitting it is the opt-in, so the consent wording sits
 * right under the button (and is what gets stored with the sign-up).
 */
export function NewsletterSignup({
  source,
  compact = false,
}: {
  source: "FOOTER" | "NEWSLETTER_PAGE" | "CONTACT_PAGE";
  compact?: boolean;
}) {
  const id = useId();
  const [outcome, setOutcome] = useState<NewsletterOutcome | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    setError(null);
    if (!EMAIL.test(email)) {
      setEmailError(email ? "Check the email address" : "Enter your email address");
      e.currentTarget.querySelector<HTMLInputElement>('input[name="email"]')?.focus();
      return;
    }
    setEmailError(null);
    setPending(true);
    try {
      const res = await storeClientApi.subscribe({
        email,
        source,
        website: String(form.get("website") ?? "") || undefined,
      });
      setOutcome(res.outcome);
    } catch (err) {
      setError(ApiError.fromUnknown(err).message);
    } finally {
      setPending(false);
    }
  }

  if (outcome) {
    return (
      <p role="status" className="border border-border bg-background px-4 py-3 text-sm">
        {outcome === "confirm_email"
          ? "Almost there. Check your inbox and open the link to confirm."
          : "You're subscribed. Every email has an unsubscribe link."}
      </p>
    );
  }

  return (
    <form onSubmit={onSubmit} className="w-full space-y-3" noValidate>
      <label htmlFor={id} className="sr-only">
        Email address
      </label>
      <div className="flex w-full gap-2">
        <Input
          id={id}
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="you@example.com"
          aria-invalid={emailError || error ? true : undefined}
          aria-describedby={emailError || error ? `${id}-error` : undefined}
          onChange={() => emailError && setEmailError(null)}
          className={compact ? "h-10" : "h-12"}
        />
        <Button type="submit" disabled={pending} size={compact ? "sm" : "md"} className={"shrink-0 " + (compact ? "h-10" : "")}>
          {pending ? "Signing up…" : "Sign up"}
        </Button>
      </div>
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
      <FieldError id={`${id}-error`} alert message={emailError ?? error} />
      <p className="text-xs leading-relaxed text-muted-foreground">
        {NEWSLETTER_FORM_CONSENT} See our{" "}
        <Link href="/legal/privacy" className="underline underline-offset-4 hover:text-foreground">
          privacy policy
        </Link>
        .
      </p>
    </form>
  );
}
