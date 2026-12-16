import type { Metadata } from "next";
import { noindex } from "@/lib/seo/metadata";
import { cachedStoreSettings } from "@/lib/server/catalog";
import { enabledPaymentMethods } from "@/lib/util/store-copy";
import { CheckoutForm } from "./checkout-form";

export const metadata: Metadata = { title: "Checkout", robots: noindex };

export const dynamic = "force-dynamic";

export default async function CheckoutPage() {
  const settings = await cachedStoreSettings();

  return (
    <div className="mx-auto w-full max-w-[1200px] px-6 py-16 md:px-12">
      <h1 className="mb-2 text-3xl font-semibold tracking-tight">Checkout</h1>
      <p className="mb-12 text-sm text-muted-foreground">
        No account needed. We deliver in {settings.deliveryArea}
        {settings.deliveryEstimate ? ` (${settings.deliveryEstimate})` : ""} and call you to confirm
        before we set out.
      </p>
      <CheckoutForm
        paymentMethods={enabledPaymentMethods(settings)}
        deliveryArea={settings.deliveryArea}
      />
    </div>
  );
}
