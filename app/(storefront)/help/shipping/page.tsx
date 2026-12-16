import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo/metadata";
import { cachedStoreSettings } from "@/lib/server/catalog";
import { formatPrice } from "@/lib/util/money";
import { paymentSummary } from "@/lib/util/store-copy";
import { PolicyPage } from "@/app/components/policy-page";

export const metadata: Metadata = pageMetadata({
  title: "Delivery",
  description: "Where Doxa delivers, what it costs and how long it takes.",
  path: "/help/shipping",
});
// Reads store settings and the policy text; rendered per request (the reads are cached).
export const dynamic = "force-dynamic";

export default async function HelpShippingPage() {
  const s = await cachedStoreSettings();
  const fee = s.deliveryFee === 0 ? "Free" : formatPrice(s.deliveryFee);
  const facts = [
    { label: "Area", value: s.deliveryArea },
    {
      label: "Fee",
      value:
        s.deliveryFee > 0 && s.freeDeliveryThreshold !== null
          ? `${fee}, free from ${formatPrice(s.freeDeliveryThreshold)}`
          : fee,
    },
    { label: "Timing", value: s.deliveryEstimate ?? "Agreed by phone after you order" },
    { label: "Payment", value: paymentSummary(s) || "Checkout is paused right now" },
  ];

  return (
    <PolicyPage slug="SHIPPING" eyebrow="Help · Delivery">
      <dl className="grid grid-cols-1 gap-x-8 gap-y-4 border border-border p-6 text-sm sm:grid-cols-2">
        {facts.map((f) => (
          <div key={f.label}>
            <dt className="mb-1 text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">{f.label}</dt>
            <dd>{f.value}</dd>
          </div>
        ))}
        <p className="text-xs text-muted-foreground sm:col-span-2">
          These come straight from the store&apos;s settings, so they are what applies to an order placed today.
        </p>
      </dl>
    </PolicyPage>
  );
}
