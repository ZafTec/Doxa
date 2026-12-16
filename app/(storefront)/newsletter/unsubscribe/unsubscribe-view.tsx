"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Eyebrow } from "@/app/components/ui/eyebrow";
import { Input } from "@/app/components/ui/input";
import { Button } from "@/app/components/ui/button";
import { storeClientApi } from "@/lib/api/endpoints/store-client";
import { ApiError } from "@/lib/api/errors";

type State = { kind: "idle" } | { kind: "working" } | { kind: "done"; email: string | null } | { kind: "error"; message: string };

/**
 * With a token (the link in an email) it unsubscribes on open: one click
 * from the inbox. It runs in the browser rather than on the server so mail
 * scanners that prefetch links don't unsubscribe people by accident.
 * Without a token it asks for the email address.
 */
export function UnsubscribeView({ token }: { token: string | null }) {
  const [state, setState] = useState<State>(token ? { kind: "working" } : { kind: "idle" });
  const started = useRef(false);

  useEffect(() => {
    if (!token || started.current) return;
    started.current = true;
    storeClientApi
      .unsubscribe({ token })
      .then((res) => setState({ kind: "done", email: res.email }))
      .catch((err) => setState({ kind: "error", message: ApiError.fromUnknown(err).message }));
  }, [token]);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setState({ kind: "working" });
    try {
      await storeClientApi.unsubscribe({
        email: String(form.get("email") ?? ""),
        website: String(form.get("website") ?? "") || undefined,
      });
      setState({ kind: "done", email: null });
    } catch (err) {
      setState({ kind: "error", message: ApiError.fromUnknown(err).message });
    }
  }

  return (
    <main className="mx-auto flex max-w-[480px] flex-col px-6 py-24 md:py-32">
      <Eyebrow className="mb-4">Newsletter</Eyebrow>
      {state.kind === "done" ? (
        <div role="status">
          <h1 className="mb-3 text-3xl font-semibold tracking-tight">You&rsquo;re unsubscribed.</h1>
          <p className="mb-8 text-sm leading-[1.55] text-muted-foreground">
            {state.email
              ? `${state.email} won't get any more newsletter emails.`
              : "If that address was on the list, it won't get any more newsletter emails."}{" "}
            Order updates for anything you buy still reach you.
          </p>
          <Link href="/newsletter" className="text-sm underline underline-offset-4">
            Changed your mind? Sign up again
          </Link>
        </div>
      ) : token && state.kind !== "error" ? (
        <p className="text-sm text-muted-foreground" role="status">
          Unsubscribing…
        </p>
      ) : (
        <>
          <h1 className="mb-3 text-3xl font-semibold tracking-tight">Unsubscribe</h1>
          <p className="mb-8 text-sm leading-[1.55] text-muted-foreground">
            Enter the email you signed up with and we&rsquo;ll stop sending the newsletter.
          </p>
          {state.kind === "error" && (
            <p role="alert" className="mb-6 border border-border bg-muted px-4 py-3 text-sm">
              {state.message}
            </p>
          )}
          <form onSubmit={onSubmit} className="flex w-full gap-2">
            <label htmlFor="unsubscribe-email" className="sr-only">
              Email address
            </label>
            <Input id="unsubscribe-email" name="email" type="email" required autoComplete="email" placeholder="you@example.com" className="h-12" />
            <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
            <Button type="submit" disabled={state.kind === "working"} className="shrink-0">
              Unsubscribe
            </Button>
          </form>
        </>
      )}
    </main>
  );
}
