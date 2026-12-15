"use client";

import { useState, type FormEvent } from "react";
import { Eyebrow } from "@/app/components/ui/eyebrow";
import { Input } from "@/app/components/ui/input";
import { Button } from "@/app/components/ui/button";
import type { NewsletterSubscription } from "@/lib/content/types";
import { storeClientApi } from "@/lib/api/endpoints/store-client";
import { ApiError } from "@/lib/api/errors";

export default function NewsletterPage() {
  const [subscribed, setSubscribed] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const subscription: NewsletterSubscription = {
      email: String(form.get("email") ?? ""),
    };
    setPending(true);
    setError(null);
    try {
      await storeClientApi.subscribe(subscription);
      setSubscribed(true);
    } catch (err) {
      setError(ApiError.fromUnknown(err).message);
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="mx-auto flex max-w-[480px] flex-col items-center px-6 py-32 text-center">
      <Eyebrow className="mb-4">Newsletter</Eyebrow>
      <h1 className="mb-3 text-3xl font-semibold tracking-tight">Stay in the loop.</h1>
      <p className="mb-10 text-sm leading-[1.55] text-muted-foreground">
        New arrivals and the occasional note from the store. No spam.
      </p>

      {subscribed ? (
        <p className="border border-border bg-muted px-4 py-3 text-sm">
          You&rsquo;re on the list.
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="flex w-full flex-col gap-3">
          {error && <p className="border border-border bg-muted px-4 py-3 text-sm">{error}</p>}
          <div className="flex w-full gap-3">
          <Input name="email" type="email" required placeholder="you@example.com" />
          <Button type="submit" disabled={pending} className="shrink-0">
            {pending ? "Joining…" : "Join"}
          </Button>
          </div>
        </form>
      )}
    </main>
  );
}
