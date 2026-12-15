import type { Metadata } from "next";
import Link from "next/link";
import { cachedStoreSettings } from "@/lib/server/catalog";
import { formatPrice } from "@/lib/util/money";
import { paymentSummary } from "@/lib/util/store-copy";
import { InfoPage } from "@/app/components/info-page";

export const metadata: Metadata = { title: "Delivery and returns" };
// Reads store settings or the catalog; rendered per request (the reads are cached).
export const dynamic = "force-dynamic";

export default async function HelpShippingPage() {
  const s = await cachedStoreSettings();
  const fee = s.deliveryFee === 0 ? "free" : formatPrice(s.deliveryFee);

  return (
    <InfoPage
      eyebrow="Help · Delivery"
      title="Delivery and returns."
      intro="Everything here comes straight from the store's settings, so it's what applies to your order today."
      sections={[
        {
          heading: "Where we deliver",
          body: <p>{s.deliveryArea}. You choose your sub-city and give an address or landmark at checkout.</p>,
        },
        {
          heading: "What it costs",
          body: (
            <p>
              Delivery is {fee}
              {s.deliveryFee > 0 && s.freeDeliveryThreshold !== null
                ? `, and free for orders of ${formatPrice(s.freeDeliveryThreshold)} or more`
                : ""}
              . The fee is shown before you place the order and never changes after.
            </p>
          ),
        },
        {
          heading: "How long it takes",
          body: (
            <p>
              {s.deliveryEstimate
                ? s.deliveryEstimate
                : "We call you after you order to agree a delivery time."}
            </p>
          ),
        },
        {
          heading: "Paying",
          body: <p>{paymentSummary(s) || "Checkout is paused right now."}. Nothing is charged online.</p>,
        },
        {
          heading: "Returns",
          body: s.returnsPolicy ? (
            <p className="whitespace-pre-line">{s.returnsPolicy}</p>
          ) : (
            <p>
              Our returns policy is still being finalized. If something is wrong with your order,{" "}
              <Link href="/contact" className="underline underline-offset-4">
                contact us
              </Link>{" "}
              and we&apos;ll sort it out.
            </p>
          ),
        },
      ]}
    />
  );
}
