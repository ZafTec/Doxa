"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { storeClientApi } from "@/lib/api/endpoints/store-client";
import { ApiError } from "@/lib/api/errors";
import { normalizeOrderNumber } from "@/lib/util/order-number";
import { Button } from "@/app/components/ui/button";
import { Input } from "@/app/components/ui/input";
import { eyebrowClassName } from "@/app/components/ui/eyebrow";

type Problem = { kind: "not_found" } | { kind: "message"; text: string };

export function TrackOrderForm({ initialNumber = "" }: { initialNumber?: string }) {
  const router = useRouter();
  const [number, setNumber] = useState(initialNumber);
  const [phone, setPhone] = useState("");
  const [problem, setProblem] = useState<Problem | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setProblem(null);
    const normalized = normalizeOrderNumber(number);
    if (!normalized) {
      setProblem({ kind: "message", text: "Order numbers have 6 letters and digits after DX-, like DX-7K3F9Q." });
      return;
    }
    setNumber(normalized);
    setPending(true);
    try {
      const found = await storeClientApi.track({ number: normalized, phone });
      router.push(`/order/${found.number}?t=${encodeURIComponent(found.accessToken)}`);
    } catch (err) {
      const apiError = ApiError.fromUnknown(err);
      setProblem(apiError.status === 404 ? { kind: "not_found" } : { kind: "message", text: apiError.message });
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      {problem?.kind === "message" && (
        <p role="alert" className="border border-border bg-muted px-4 py-3 text-sm">
          {problem.text}
        </p>
      )}
      {problem?.kind === "not_found" && (
        <div role="alert" className="space-y-2 border border-border bg-muted px-4 py-4 text-sm">
          <p className="font-medium">We couldn&apos;t find an order with that number and phone.</p>
          <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
            <li>Check the number on your order page, SMS or email. It looks like DX-7K3F9Q.</li>
            <li>Use the phone number you entered at checkout.</li>
            <li>
              Still stuck?{" "}
              <Link href="/contact" className="text-foreground underline underline-offset-4">
                Contact us
              </Link>{" "}
              with your order number and we&apos;ll find it.
            </li>
          </ul>
        </div>
      )}
      <label className="block space-y-2">
        <span className={"block " + eyebrowClassName}>Order number</span>
        <Input
          value={number}
          onChange={(e) => setNumber(e.target.value)}
          onBlur={() => setNumber((n) => normalizeOrderNumber(n) ?? n)}
          placeholder="DX-7K3F9Q"
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
          className="font-mono tracking-[0.08em]"
          required
        />
      </label>
      <label className="block space-y-2">
        <span className={"block " + eyebrowClassName}>Phone used at checkout</span>
        <Input
          type="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="0911 234 567"
          autoComplete="tel"
          required
        />
      </label>
      <Button type="submit" size="lg" className="w-full" disabled={pending || !number.trim() || !phone.trim()}>
        {pending ? "Looking…" : "Find my order"}
      </Button>
    </form>
  );
}
