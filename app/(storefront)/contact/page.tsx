"use client";

import { useState, type FormEvent } from "react";
import { Eyebrow, eyebrowBaseClassName } from "@/app/components/ui/eyebrow";
import { Input, Textarea } from "@/app/components/ui/input";
import { Button } from "@/app/components/ui/button";
import type { ContactSubmission } from "@/lib/content/types";
import { storeClientApi } from "@/lib/api/endpoints/store-client";
import { ApiError } from "@/lib/api/errors";

// Messages are stored and show up in the admin panel under Messages.

export default function ContactPage() {
  const [sent, setSent] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const submission: ContactSubmission = {
      name: String(form.get("name") ?? ""),
      email: String(form.get("email") ?? ""),
      subject: String(form.get("subject") ?? ""),
      message: String(form.get("message") ?? ""),
    };
    setPending(true);
    setError(null);
    try {
      await storeClientApi.contact({ ...submission, website: String(form.get("website") ?? "") || undefined });
      setSent(true);
    } catch (err) {
      setError(ApiError.fromUnknown(err).message);
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="mx-auto max-w-[560px] px-6 py-20 md:px-12">
      <Eyebrow className="mb-3">Contact</Eyebrow>
      <h1 className="mb-3 text-3xl font-semibold tracking-tight">Get in touch.</h1>
      <p className="mb-10 text-sm leading-[1.55] text-muted-foreground">
        Questions about a watch, an order or delivery? Send a message and we&rsquo;ll
        reply by email.
      </p>

      {sent ? (
        <p className="border border-border bg-muted px-4 py-3 text-sm">
          Thanks, your message is in. We&rsquo;ll reply by email.
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6">
          {error && <p className="border border-border bg-muted px-4 py-3 text-sm">{error}</p>}
          <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
          <label className="block space-y-2">
            <span className={eyebrowBaseClassName + " block text-muted-foreground"}>
              Name
            </span>
            <Input name="name" required placeholder="Your name" />
          </label>
          <label className="block space-y-2">
            <span className={eyebrowBaseClassName + " block text-muted-foreground"}>
              Email
            </span>
            <Input name="email" type="email" required placeholder="you@example.com" />
          </label>
          <label className="block space-y-2">
            <span className={eyebrowBaseClassName + " block text-muted-foreground"}>
              Subject
            </span>
            <Input name="subject" required placeholder="Question about an order" />
          </label>
          <label className="block space-y-2">
            <span className={eyebrowBaseClassName + " block text-muted-foreground"}>
              Message
            </span>
            <Textarea name="message" required rows={5} className="min-h-32" />
          </label>
          <Button type="submit" disabled={pending} className="w-full">
            {pending ? "Sending…" : "Send message"}
          </Button>
        </form>
      )}
    </main>
  );
}
