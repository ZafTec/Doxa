import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo/metadata";
import Link from "next/link";
import { cachedStoreSettings } from "@/lib/server/catalog";
import { paymentSummary } from "@/lib/util/store-copy";
import { InfoPage } from "@/app/components/info-page";
import { textLinkClassName } from "@/app/components/ui/text-link";

export const metadata: Metadata = pageMetadata({
  title: "FAQ",
  description: "Answers to common questions about buying a watch from Doxa: ordering, payment, delivery and returns.",
  path: "/help/faq",
});
// Reads store settings or the catalog; rendered per request (the reads are cached).
export const dynamic = "force-dynamic";

const link = textLinkClassName;

export default async function HelpFaqPage() {
  const s = await cachedStoreSettings();

  return (
    <InfoPage
      eyebrow="Help · FAQ"
      title="Questions, answered."
      sections={[
        {
          heading: "Do I need an account?",
          body: <p>No. You check out as a guest with your name, phone and delivery address.</p>,
        },
        {
          heading: "How do I pay?",
          body: (
            <p>
              {paymentSummary(s) || "Checkout is paused right now"}. Nothing is charged on the site.
              {s.bankTransferEnabled
                ? " For bank transfer, the account details show on your order page right after you order."
                : ""}
            </p>
          ),
        },
        {
          heading: "Are the prices final?",
          body: (
            <p>
              Yes. The price on the page is what you pay, plus the delivery fee shown at checkout. If a
              price changes while a watch sits in your bag, checkout shows you the new one before you
              order.
            </p>
          ),
        },
        {
          heading: "How do I follow my order?",
          body: (
            <p>
              Keep the link on your order page, or use{" "}
              <Link href="/track-order" className={link}>
                Track an order
              </Link>{" "}
              with your order number and phone.
            </p>
          ),
        },
        {
          heading: "Where do you deliver?",
          body: (
            <p>
              {s.deliveryArea}. See{" "}
              <Link href="/help/shipping" className={link}>
                delivery
              </Link>{" "}
              for fees and timing, and{" "}
              <Link href="/help/returns" className={link}>
                returns
              </Link>{" "}
              for exchanges and refunds.
            </p>
          ),
        },
        {
          heading: "Something else?",
          body: (
            <p>
              <Link href="/contact" className={link}>
                Send us a message
              </Link>
              {s.contactPhone ? ` or call ${s.contactPhone}` : ""}.
            </p>
          ),
        },
      ]}
    />
  );
}
