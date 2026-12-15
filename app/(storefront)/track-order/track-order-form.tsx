"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { storeClientApi } from "@/lib/api/endpoints/store-client";
import { ApiError } from "@/lib/api/errors";
import { Button } from "@/app/components/ui/button";
import { Input } from "@/app/components/ui/input";
import { eyebrowClassName } from "@/app/components/ui/eyebrow";

export function TrackOrderForm() {
  const router = useRouter();
  const [number, setNumber] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setPending(true);
    try {
      const found = await storeClientApi.track({ number: number.trim(), phone });
      router.push(`/order/${found.number}?t=${encodeURIComponent(found.accessToken)}`);
    } catch (err) {
      setError(ApiError.fromUnknown(err).message);
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      {error && <p className="border border-border bg-muted px-4 py-3 text-sm">{error}</p>}
      <label className="block space-y-2">
        <span className={"block " + eyebrowClassName}>Order number</span>
        <Input value={number} onChange={(e) => setNumber(e.target.value)} placeholder="DX-7K3F9Q" required />
      </label>
      <label className="block space-y-2">
        <span className={"block " + eyebrowClassName}>Phone used at checkout</span>
        <Input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="0911 234 567" required />
      </label>
      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending ? "Looking…" : "Find my order"}
      </Button>
    </form>
  );
}
