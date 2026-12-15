"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { storeClientApi, type StoreSettingsDto } from "@/lib/api/endpoints/store-client";
import { ApiError } from "@/lib/api/errors";
import { minorToMajorString, parseMajorToMinor } from "@/lib/util/money";
import { FormField, inputClassName, SubmitButton } from "@/app/admin/components/form-field";
import { FormError, FormNotice } from "@/app/admin/components/form-error";

export function SettingsForm({ settings }: { settings: StoreSettingsDto }) {
  const router = useRouter();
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
    returnsPolicy: settings.returnsPolicy ?? "",
  });
  const [error, setError] = useState<string | null>(null);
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
    if (deliveryFee === null || (values.freeDeliveryThreshold.trim() && threshold === null)) {
      setError("Enter amounts in birr, like 150 or 150.50");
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
        returnsPolicy: values.returnsPolicy || null,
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
    <form onSubmit={onSubmit} className="space-y-6">
      <FormError message={error} />
      <FormNotice message={saved} />

      <FormField label="Delivery fee (birr)">
        <input
          className={inputClassName + " tabular-nums"}
          inputMode="decimal"
          value={values.deliveryFee}
          onChange={(e) => set("deliveryFee", e.target.value)}
        />
      </FormField>
      <FormField label="Free delivery from (birr, leave empty for never)">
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

      <fieldset className="space-y-3">
        <legend className="mb-2 text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
          Payment methods
        </legend>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={values.cashOnDeliveryEnabled}
            onChange={(e) => set("cashOnDeliveryEnabled", e.target.checked)}
          />
          Pay on delivery
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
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

      <FormField label="Contact phone (optional)">
        <input className={inputClassName} value={values.contactPhone} onChange={(e) => set("contactPhone", e.target.value)} />
      </FormField>
      <FormField label="Contact email (optional)">
        <input
          type="email"
          className={inputClassName}
          value={values.contactEmail}
          onChange={(e) => set("contactEmail", e.target.value)}
        />
      </FormField>
      <FormField label="Returns policy (optional, shown on the help pages)">
        <textarea
          rows={5}
          className={inputClassName}
          value={values.returnsPolicy}
          placeholder="Leave empty until the policy is decided. The store then says it's being finalized."
          onChange={(e) => set("returnsPolicy", e.target.value)}
        />
      </FormField>

      <SubmitButton pending={pending}>Save settings</SubmitButton>
    </form>
  );
}
