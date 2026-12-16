"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { storeClientApi } from "@/lib/api/endpoints/store-client";
import { ApiError } from "@/lib/api/errors";
import { normalizeOrderNumber } from "@/lib/util/order-number";
import { Button } from "@/app/components/ui/button";
import { Input } from "@/app/components/ui/input";
import { Field, FormAlert, focusFirstInvalid } from "@/app/components/ui/form-feedback";
import { textLinkClassName } from "@/app/components/ui/text-link";

type Problem = { kind: "not_found" } | { kind: "message"; text: string };
type Errors = Partial<Record<"number" | "phone", string>>;

export function TrackOrderForm({ initialNumber = "" }: { initialNumber?: string }) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [number, setNumber] = useState(initialNumber);
  const [phone, setPhone] = useState("");
  const [problem, setProblem] = useState<Problem | null>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [pending, setPending] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setProblem(null);
    const normalized = normalizeOrderNumber(number);
    const found: Errors = {};
    if (!number.trim()) found.number = "Enter your order number";
    else if (!normalized) found.number = "Order numbers have 6 letters and digits after DX-, like DX-7K3F9Q";
    if (!phone.trim()) found.phone = "Enter the phone number you used at checkout";
    else if (phone.replace(/\D/g, "").length < 9) found.phone = "Check the phone number, like 0911 234 567";
    setErrors(found);
    if (Object.keys(found).length > 0 || !normalized) {
      focusFirstInvalid(formRef.current);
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
    <form ref={formRef} onSubmit={onSubmit} className="space-y-5" noValidate>
      {problem?.kind === "message" && <FormAlert message={problem.text} />}
      {problem?.kind === "not_found" && (
        <FormAlert>
          <p className="font-medium">We couldn&apos;t find an order with that number and phone.</p>
          <ul className="list-disc space-y-1 pl-5 text-foreground/80">
            <li>Check the number on your order page, SMS or email. It looks like DX-7K3F9Q.</li>
            <li>Use the phone number you entered at checkout.</li>
            <li>
              Still stuck?{" "}
              <Link href="/contact" className={"text-foreground " + textLinkClassName}>
                Contact us
              </Link>{" "}
              with your order number and we&apos;ll find it.
            </li>
          </ul>
        </FormAlert>
      )}
      <Field label="Order number" error={errors.number}>
        <Input
          value={number}
          onChange={(e) => {
            setNumber(e.target.value);
            if (errors.number) setErrors((x) => ({ ...x, number: undefined }));
          }}
          onBlur={() => setNumber((n) => normalizeOrderNumber(n) ?? n)}
          placeholder="DX-7K3F9Q"
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
          className="font-mono tracking-[0.08em]"
          required
        />
      </Field>
      <Field label="Phone used at checkout" error={errors.phone}>
        <Input
          type="tel"
          value={phone}
          onChange={(e) => {
            setPhone(e.target.value);
            if (errors.phone) setErrors((x) => ({ ...x, phone: undefined }));
          }}
          placeholder="0911 234 567"
          autoComplete="tel"
          required
        />
      </Field>
      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending ? "Looking…" : "Find my order"}
      </Button>
    </form>
  );
}
