"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useCartStore } from "@/lib/store";
import { useHasMounted } from "@/lib/util/use-has-mounted";
import { formatPrice } from "@/lib/util/money";
import { storeClientApi, type Quote } from "@/lib/api/endpoints/store-client";
import { ApiError } from "@/lib/api/errors";
import {
  ADDIS_ABABA_SUBCITIES,
  PAYMENT_METHOD_LABELS,
  normalizeEthiopianPhone,
  type PaymentMethod,
  type Subcity,
} from "@/lib/content/commerce";
import { Button, buttonVariants } from "@/app/components/ui/button";
import { Eyebrow, eyebrowClassName } from "@/app/components/ui/eyebrow";
import { Input, Select, Textarea } from "@/app/components/ui/input";
import { ProductImage } from "@/app/components/product-image";
import { NEWSLETTER_CHECKBOX_CONSENT } from "@/lib/content/newsletter";

const PAYMENT_HELP: Record<PaymentMethod, string> = {
  CASH_ON_DELIVERY: "Pay the courier in cash when your watch arrives.",
  BANK_TRANSFER: "You'll see the account details after placing the order. We ship once the transfer arrives.",
};

type Errors = Partial<Record<"customerName" | "phone" | "email" | "subcity" | "addressLine", string>>;

export function CheckoutForm({
  paymentMethods,
  deliveryArea,
}: {
  paymentMethods: PaymentMethod[];
  deliveryArea: string;
}) {
  const router = useRouter();
  const mounted = useHasMounted();
  const rawLines = useCartStore((s) => s.lines);
  const setQuantity = useCartStore((s) => s.setQuantity);
  const clearCart = useCartStore((s) => s.clear);
  const lines = useMemo(() => (mounted ? rawLines : []), [mounted, rawLines]);

  const [quote, setQuote] = useState<Quote | null>(null);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [pending, setPending] = useState(false);
  const [placedHref, setPlacedHref] = useState<string | null>(null);
  const [form, setForm] = useState({
    customerName: "",
    phone: "",
    email: "",
    subcity: "" as Subcity | "",
    addressLine: "",
    notes: "",
    paymentMethod: (paymentMethods[0] ?? "CASH_ON_DELIVERY") as PaymentMethod,
    newsletterOptIn: false,
    website: "",
  });

  const lineKey = lines.map((l) => `${l.variantId}:${l.quantity}`).join(",");

  useEffect(() => {
    if (!mounted || lines.length === 0) return;
    let cancelled = false;
    storeClientApi
      .quote(lines.map((l) => ({ variantId: l.variantId, quantity: l.quantity })))
      .then((q) => {
        if (!cancelled) {
          setQuote(q);
          setQuoteError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) setQuoteError(ApiError.fromUnknown(err).message);
      });
    return () => {
      cancelled = true;
    };
    // lineKey captures every change to lines that matters for pricing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mounted, lineKey]);

  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  function validate(): Errors {
    const next: Errors = {};
    if (form.customerName.trim().length < 2) next.customerName = "Enter your name";
    if (!normalizeEthiopianPhone(form.phone)) next.phone = "Enter an Ethiopian mobile number, like 0911 234 567";
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) next.email = "Check the email address";
    if (form.newsletterOptIn && !form.email.trim()) next.email = "Add your email to get the newsletter";
    if (!form.subcity) next.subcity = "Choose your sub-city";
    if (form.addressLine.trim().length < 3) next.addressLine = "Tell us where to deliver";
    return next;
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitError(null);
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0 || !form.subcity) return;

    setPending(true);
    try {
      const order = await storeClientApi.placeOrder({
        lines: lines.map((l) => ({ variantId: l.variantId, quantity: l.quantity })),
        customerName: form.customerName,
        phone: form.phone,
        email: form.email || undefined,
        subcity: form.subcity,
        addressLine: form.addressLine,
        notes: form.notes || undefined,
        paymentMethod: form.paymentMethod,
        newsletterOptIn: form.newsletterOptIn,
        website: form.website || undefined,
      });
      const href = `/order/${order.number}?t=${encodeURIComponent(order.accessToken)}`;
      setPlacedHref(href);
      clearCart();
      router.push(href, { transitionTypes: ["nav-forward"] });
    } catch (err) {
      setSubmitError(ApiError.fromUnknown(err).message);
      // Prices or stock may have moved; refresh the summary.
      storeClientApi
        .quote(lines.map((l) => ({ variantId: l.variantId, quantity: l.quantity })))
        .then(setQuote)
        .catch(() => {});
      setPending(false);
    }
  }

  if (!mounted) {
    return <p className="text-sm text-muted-foreground">Loading your bag…</p>;
  }

  if (placedHref) {
    return (
      <p className="text-sm text-muted-foreground">
        Order placed. Opening your order…{" "}
        <Link href={placedHref} className="underline underline-offset-4">
          Open it now
        </Link>
      </p>
    );
  }

  if (lines.length === 0) {
    return (
      <div className="border border-border p-8 text-center">
        <p className="mb-4 text-sm text-muted-foreground">Your bag is empty.</p>
        <Link href="/" className={buttonVariants({ size: "sm" })}>
          Browse watches
        </Link>
      </div>
    );
  }

  if (paymentMethods.length === 0) {
    return (
      <p className="border border-border px-4 py-3 text-sm">
        Checkout is paused right now. Please try again later.
      </p>
    );
  }

  const blocked = !quote || !quote.ok;
  const label = (text: string) => <span className={"block " + eyebrowClassName}>{text}</span>;
  const fieldError = (key: keyof Errors) =>
    errors[key] ? (
      <span className="block text-xs font-medium underline decoration-2 underline-offset-2">{errors[key]}</span>
    ) : null;

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-12 lg:grid-cols-[1fr_400px]">
      <div className="space-y-10">
        <section className="space-y-5">
          <Eyebrow as="h2">Contact</Eyebrow>
          <label className="block space-y-2">
            {label("Full name")}
            <Input autoComplete="name" value={form.customerName} onChange={(e) => set("customerName", e.target.value)} />
            {fieldError("customerName")}
          </label>
          <label className="block space-y-2">
            {label("Phone (we call to confirm delivery)")}
            <Input
              type="tel"
              autoComplete="tel"
              inputMode="tel"
              placeholder="0911 234 567"
              value={form.phone}
              onChange={(e) => set("phone", e.target.value)}
            />
            {fieldError("phone")}
          </label>
          <label className="block space-y-2">
            {label("Email (optional)")}
            <Input type="email" autoComplete="email" value={form.email} onChange={(e) => set("email", e.target.value)} />
            {fieldError("email")}
          </label>
          {/* Marketing opt-in: never pre-ticked, and separate from the order itself. */}
          <label className="flex cursor-pointer items-start gap-3 text-sm">
            <input
              type="checkbox"
              checked={form.newsletterOptIn}
              onChange={(e) => set("newsletterOptIn", e.target.checked)}
              className="mt-1 size-4 shrink-0 accent-[var(--accent)]"
            />
            <span className="text-muted-foreground">{NEWSLETTER_CHECKBOX_CONSENT}</span>
          </label>
        </section>

        <section className="space-y-5">
          <Eyebrow as="h2">Delivery in {deliveryArea}</Eyebrow>
          <label className="block space-y-2">
            {label("Sub-city")}
            <Select value={form.subcity} onChange={(e) => set("subcity", e.target.value as Subcity)}>
              <option value="" disabled>
                Choose your sub-city
              </option>
              {ADDIS_ABABA_SUBCITIES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </Select>
            {fieldError("subcity")}
          </label>
          <label className="block space-y-2">
            {label("Address (woreda, area, landmark, house or office)")}
            <Textarea
              rows={3}
              autoComplete="street-address"
              value={form.addressLine}
              onChange={(e) => set("addressLine", e.target.value)}
            />
            {fieldError("addressLine")}
          </label>
          <label className="block space-y-2">
            {label("Notes for the courier (optional)")}
            <Textarea rows={2} value={form.notes} onChange={(e) => set("notes", e.target.value)} />
          </label>
          {/* Honeypot for bots; hidden from people and screen readers. */}
          <input
            type="text"
            tabIndex={-1}
            autoComplete="off"
            aria-hidden
            className="hidden"
            value={form.website}
            onChange={(e) => set("website", e.target.value)}
          />
        </section>

        <section className="space-y-4">
          <Eyebrow as="h2">Payment</Eyebrow>
          {paymentMethods.map((m) => (
            <label
              key={m}
              className={
                "flex cursor-pointer gap-3 border p-4 text-sm transition-colors " +
                (form.paymentMethod === m ? "border-accent" : "border-border hover:border-muted-foreground")
              }
            >
              <input
                type="radio"
                name="paymentMethod"
                value={m}
                checked={form.paymentMethod === m}
                onChange={() => set("paymentMethod", m)}
                className="mt-0.5"
              />
              <span>
                <span className="block font-medium">{PAYMENT_METHOD_LABELS[m]}</span>
                <span className="text-muted-foreground">{PAYMENT_HELP[m]}</span>
              </span>
            </label>
          ))}
        </section>
      </div>

      <aside className="space-y-6 self-start border border-border p-6 lg:sticky lg:top-24">
        <Eyebrow as="h2">Your order</Eyebrow>
        {quoteError && <p className="text-sm underline decoration-2 underline-offset-2">{quoteError}</p>}
        <ul className="divide-y divide-border">
          {lines.map((line) => {
            const q = quote?.lines.find((l) => l.variantId === line.variantId);
            return (
              <li key={line.variantId} className="flex gap-3 py-3">
                <ProductImage
                  brand={line.brand}
                  src={line.image}
                  placeholderKey={line.itemId}
                  alt={`${line.brand} ${line.description}`}
                  className="size-16 shrink-0"
                />
                <div className="flex-1 text-sm">
                  <span className="block font-medium leading-tight">{line.description}</span>
                  <span className="text-xs text-muted-foreground">
                    {line.color} · {line.quantity} × {formatPrice(q?.unitPrice ?? line.unitPrice)}
                  </span>
                  {q?.problem === "missing" && (
                    <span className="block text-xs underline decoration-2 underline-offset-2">No longer available</span>
                  )}
                  {q?.problem === "out_of_stock" && (
                    <span className="block text-xs underline decoration-2 underline-offset-2">Sold out</span>
                  )}
                  {q?.problem === "not_enough_stock" && (
                    <button
                      type="button"
                      onClick={() => setQuantity(line.variantId, q.available)}
                      className="block text-xs underline decoration-2 underline-offset-2"
                    >
                      Only {q.available} left. Change to {q.available}
                    </button>
                  )}
                  {(q?.problem === "missing" || q?.problem === "out_of_stock") && (
                    <button
                      type="button"
                      onClick={() => setQuantity(line.variantId, 0)}
                      className="block text-xs underline underline-offset-2"
                    >
                      Remove from bag
                    </button>
                  )}
                  {q && q.unitPrice !== line.unitPrice && q.problem !== "missing" && (
                    <span className="block text-xs text-muted-foreground">
                      Price is now {formatPrice(q.unitPrice)} (was {formatPrice(line.unitPrice)})
                    </span>
                  )}
                </div>
              </li>
            );
          })}
        </ul>

        <dl className="space-y-2 border-t border-border pt-4 text-sm tabular-nums">
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Subtotal</dt>
            <dd>{quote ? formatPrice(quote.subtotal) : "…"}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Delivery</dt>
            <dd>{quote ? (quote.deliveryFee === 0 ? "Free" : formatPrice(quote.deliveryFee)) : "…"}</dd>
          </div>
          <div className="flex justify-between text-base font-medium">
            <dt>Total</dt>
            <dd>{quote ? formatPrice(quote.total) : "…"}</dd>
          </div>
        </dl>

        {submitError && <p className="text-sm underline decoration-2 underline-offset-2">{submitError}</p>}

        <Button type="submit" size="lg" className="w-full" disabled={pending || blocked}>
          {pending ? "Placing order…" : quote ? `Place order · ${formatPrice(quote.total)}` : "Checking prices…"}
        </Button>
        <p className="text-xs text-muted-foreground">
          Prices and stock are checked again when you place the order. Nothing is charged online.
        </p>
        <p className="text-xs text-muted-foreground">
          By placing the order you agree to our{" "}
          <Link href="/legal/terms" className="underline underline-offset-4" target="_blank">
            terms
          </Link>
          . See{" "}
          <Link href="/help/shipping" className="underline underline-offset-4" target="_blank">
            delivery
          </Link>{" "}
          and{" "}
          <Link href="/help/returns" className="underline underline-offset-4" target="_blank">
            returns
          </Link>
          .
        </p>
      </aside>
    </form>
  );
}
