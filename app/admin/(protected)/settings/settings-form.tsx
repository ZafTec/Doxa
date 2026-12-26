"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { storeClientApi, type StoreSettingsDto } from "@/lib/api/endpoints/store-client";
import { ApiError } from "@/lib/api/errors";
import { minorToMajorString, parseMajorToMinor } from "@/lib/util/money";
import { FormField, inputClassName, SubmitButton } from "@/app/admin/components/form-field";
import { FormError, FormNotice } from "@/app/admin/components/form-error";
import { focusFirstInvalid } from "@/app/components/ui/form-feedback";
import { textLinkClassName } from "@/app/components/ui/text-link";

type FieldErrors = Partial<Record<"deliveryFee" | "freeDeliveryThreshold" | "contactEmail" | "lowStockThreshold" | "stockYellowBelow", string>>;

export function SettingsForm({ settings }: { settings: StoreSettingsDto }) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [values, setValues] = useState({
    deliveryFee: minorToMajorString(settings.deliveryFee),
    freeDeliveryThreshold:
      settings.freeDeliveryThreshold === null ? "" : minorToMajorString(settings.freeDeliveryThreshold),
    deliveryArea: settings.deliveryArea,
    deliveryEstimate: settings.deliveryEstimate ?? "",
    cashOnDeliveryEnabled: settings.cashOnDeliveryEnabled,
    bankTransferEnabled: settings.bankTransferEnabled,
    bankTransferInstructions: settings.bankTransferInstructions ?? "",
    contactPhone: settings.contactPhone ?? "",
    contactEmail: settings.contactEmail ?? "",
    lowStockThreshold: String(settings.lowStockThreshold),
    stockRedBelow: String(settings.stockRedBelow),
    stockOrangeBelow: String(settings.stockOrangeBelow),
    stockYellowBelow: String(settings.stockYellowBelow),
  });
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [saved, setSaved] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const set = <K extends keyof typeof values>(key: K, value: (typeof values)[K]) =>
    setValues((v) => ({ ...v, [key]: value }));

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaved(null);
    const deliveryFee = parseMajorToMinor(values.deliveryFee || "0");
    const threshold = values.freeDeliveryThreshold.trim() ? parseMajorToMinor(values.freeDeliveryThreshold) : null;
    const lowStockThreshold = Number(values.lowStockThreshold.trim() || "0");
    const found: FieldErrors = {};
    if (deliveryFee === null) found.deliveryFee = "Enter an amount in birr, like 150 or 150.50";
    if (values.freeDeliveryThreshold.trim() && threshold === null)
      found.freeDeliveryThreshold = "Enter an amount in birr, like 1500, or leave it empty";
    if (values.contactEmail.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.contactEmail.trim()))
      found.contactEmail = "Check the email address";
    if (!Number.isInteger(lowStockThreshold) || lowStockThreshold < 0 || lowStockThreshold > 1000)
      found.lowStockThreshold = "Use a whole number from 0 to 1000";
    const bands = [values.stockRedBelow, values.stockOrangeBelow, values.stockYellowBelow].map((v) => Number(v.trim() || "0"));
    const [stockRedBelow, stockOrangeBelow, stockYellowBelow] = bands;
    if (bands.some((n) => !Number.isInteger(n) || n < 0 || n > 1000) || stockRedBelow > stockOrangeBelow || stockOrangeBelow > stockYellowBelow)
      found.stockYellowBelow = "Use whole numbers up to 1000 that go up: red, then orange, then yellow";
    setFieldErrors(found);
    if (Object.keys(found).length > 0 || deliveryFee === null) {
      focusFirstInvalid(formRef.current);
      return;
    }
    setPending(true);
    try {
      await storeClientApi.updateSettings({
        ...values,
        deliveryFee,
        freeDeliveryThreshold: threshold,
        deliveryEstimate: values.deliveryEstimate || null,
        bankTransferInstructions: values.bankTransferInstructions || null,
        contactPhone: values.contactPhone || null,
        contactEmail: values.contactEmail || null,
        lowStockThreshold,
        stockRedBelow,
        stockOrangeBelow,
        stockYellowBelow,
      });
      setSaved("Settings saved. The storefront shows them within a few seconds.");
      router.refresh();
    } catch (err) {
      setError(ApiError.fromUnknown(err).message);
    } finally {
      setPending(false);
    }
  }

  return (
    <form ref={formRef} onSubmit={onSubmit} noValidate className="space-y-6">
      <FormError message={error} />
      <FormNotice message={saved} />

      <div className="border-t border-border pt-6">
        <h2 className="text-lg font-semibold tracking-tight">Delivery</h2>
        <p className="text-sm text-muted-foreground">What it costs and where you deliver.</p>
      </div>
      <FormField label="Delivery fee (birr)" error={fieldErrors.deliveryFee}>
        <input
          className={inputClassName + " tabular-nums"}
          inputMode="decimal"
          value={values.deliveryFee}
          onChange={(e) => set("deliveryFee", e.target.value)}
        />
      </FormField>
      <FormField label="Free delivery from (birr, leave empty for never)" error={fieldErrors.freeDeliveryThreshold}>
        <input
          className={inputClassName + " tabular-nums"}
          inputMode="decimal"
          value={values.freeDeliveryThreshold}
          onChange={(e) => set("freeDeliveryThreshold", e.target.value)}
        />
      </FormField>
      <FormField label="Delivery area">
        <input className={inputClassName} value={values.deliveryArea} onChange={(e) => set("deliveryArea", e.target.value)} />
      </FormField>
      <FormField label="Delivery time shown to shoppers (optional)">
        <input
          className={inputClassName}
          value={values.deliveryEstimate}
          placeholder="Leave empty until you have a real estimate"
          onChange={(e) => set("deliveryEstimate", e.target.value)}
        />
      </FormField>

      <div className="border-t border-border pt-6">
        <h2 className="text-lg font-semibold tracking-tight">Payment</h2>
        <p className="text-sm text-muted-foreground">How shoppers can pay.</p>
      </div>
      <fieldset className="space-y-1">
        <legend className="sr-only">Payment methods</legend>
        <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
          <input
            type="checkbox"
            className="size-5"
            checked={values.cashOnDeliveryEnabled}
            onChange={(e) => set("cashOnDeliveryEnabled", e.target.checked)}
          />
          Pay on delivery
        </label>
        <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
          <input
            type="checkbox"
            className="size-5"
            checked={values.bankTransferEnabled}
            onChange={(e) => set("bankTransferEnabled", e.target.checked)}
          />
          Bank transfer (shoppers see the instructions below after ordering)
        </label>
      </fieldset>
      <FormField label="Bank transfer instructions">
        <textarea
          rows={4}
          className={inputClassName}
          value={values.bankTransferInstructions}
          placeholder="Bank, account name and number, and what to put as the reference (the order number)."
          onChange={(e) => set("bankTransferInstructions", e.target.value)}
        />
      </FormField>

      <div className="border-t border-border pt-6">
        <h2 className="text-lg font-semibold tracking-tight">Contact</h2>
        <p className="text-sm text-muted-foreground">Shown to shoppers who need help.</p>
      </div>
      <FormField label="Contact phone (optional)">
        <input className={inputClassName} value={values.contactPhone} onChange={(e) => set("contactPhone", e.target.value)} />
      </FormField>
      <FormField label="Contact email (optional)" error={fieldErrors.contactEmail}>
        <input
          type="email"
          className={inputClassName}
          value={values.contactEmail}
          onChange={(e) => set("contactEmail", e.target.value)}
        />
      </FormField>
      <div className="border-t border-border pt-6">
        <h2 className="text-lg font-semibold tracking-tight">Stock warning</h2>
        <p className="text-sm text-muted-foreground">When to tell you a watch is running out.</p>
      </div>
      <FormField label="Low stock warning at (units per variant, 0 turns it off)" error={fieldErrors.lowStockThreshold}>
        <input
          className={inputClassName + " tabular-nums"}
          inputMode="numeric"
          value={values.lowStockThreshold}
          onChange={(e) => set("lowStockThreshold", e.target.value)}
        />
      </FormField>
      <p className="text-xs text-muted-foreground">
        Shoppers see &ldquo;Only N left&rdquo; at or below this, and the dashboard and Inventory list it as low.
        Returns, delivery, terms and privacy text now live under{" "}
        <Link href="/admin/policies" className={textLinkClassName}>
          Policies
        </Link>
        .
      </p>

      <fieldset>
        <legend className="text-sm font-medium">Stock colours</legend>
        <p className="text-xs text-muted-foreground">A count below a number takes that colour. 0 turns a colour off.</p>
        <div className="mt-3 grid gap-4 sm:grid-cols-3">
          {(
            [
              ["stockRedBelow", "Red below", "text-danger!"],
              ["stockOrangeBelow", "Orange below", "text-stock-orange!"],
              ["stockYellowBelow", "Yellow below", "text-stock-yellow!"],
            ] as const
          ).map(([key, label, tone]) => (
            <FormField key={key} label={label} error={key === "stockYellowBelow" ? fieldErrors.stockYellowBelow : undefined}>
              <input
                className={`${inputClassName} tabular-nums font-semibold ${tone}`}
                inputMode="numeric"
                value={values[key]}
                onChange={(e) => set(key, e.target.value)}
              />
            </FormField>
          ))}
        </div>
      </fieldset>

      <div className="sticky bottom-0 border-t border-border bg-background py-4">
        <SubmitButton pending={pending}>Save settings</SubmitButton>
      </div>
    </form>
  );
}
