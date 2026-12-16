"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Eyebrow } from "@/app/components/ui/eyebrow";
import { Input } from "@/app/components/ui/input";
import { Button } from "@/app/components/ui/button";
import { storeClientApi } from "@/lib/api/endpoints/store-client";
import { ApiError } from "@/lib/api/errors";
import { FieldError, FormAlert } from "@/app/components/ui/form-feedback";
import { textLinkClassName } from "@/app/components/ui/text-link";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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
  const [emailError, setEmailError] = useState<string | null>(null);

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
    const email = String(form.get("email") ?? "").trim();
    if (!EMAIL.test(email)) {
      setEmailError(email ? "Check the email address" : "Enter the email you signed up with");
      e.currentTarget.querySelector<HTMLInputElement>('input[name="email"]')?.focus();
      return;
    }
    setEmailError(null);
    setState({ kind: "working" });
    try {
      await storeClientApi.unsubscribe({
        email,
        website: String(form.get("website") ?? "") || undefined,
      });
      setState({ kind: "done", email: null });
    } catch (err) {
      setState({ kind: "error", message: ApiError.fromUnknown(err).message });
    }
  }

  return (
    <div className="mx-auto flex max-w-[480px] flex-col px-6 py-24 md:py-32">
      <Eyebrow className="mb-4">Newsletter</Eyebrow>
      {state.kind === "done" ? (
        <div role="status">
          <h1 className="mb-3 text-3xl font-semibold tracking-tight">You&rsquo;re unsubscribed.</h1>
          <p className="mb-8 text-sm leading-[1.55] text-muted-foreground">
            {state.email
              ? `${state.email} won't get any more newsletter emails.`
              : "If that address was on the list, it won't get any more newsletter emails."}{" "}
            This only stops the newsletter.
          </p>
          <Link href="/newsletter" className={"text-sm " + textLinkClassName}>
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
          {state.kind === "error" && <FormAlert className="mb-6" message={state.message} />}
          <form onSubmit={onSubmit} noValidate className="space-y-2">
            <div className="flex w-full gap-2">
            <label htmlFor="unsubscribe-email" className="sr-only">
              Email address
            </label>
            <Input
              id="unsubscribe-email"
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder="you@example.com"
              className="h-12"
              aria-invalid={emailError ? true : undefined}
              aria-describedby={emailError ? "unsubscribe-email-error" : undefined}
              onChange={() => emailError && setEmailError(null)}
            />
            <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
            <Button type="submit" disabled={state.kind === "working"} className="shrink-0">
              Unsubscribe
            </Button>
            </div>
            <FieldError id="unsubscribe-email-error" message={emailError} />
          </form>
        </>
      )}
    </div>
  );
}
