import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo/metadata";
import { Eyebrow } from "@/app/components/ui/eyebrow";
import { TrackOrderForm } from "./track-order-form";

export const metadata: Metadata = pageMetadata({
  title: "Track an order",
  description: "Check the status of a Doxa order with your order number and phone number.",
  path: "/track-order",
  noindex: true,
});

export default function TrackOrderPage() {
  return (
    <div className="mx-auto w-full max-w-[480px] px-6 py-20">
      <Eyebrow as="p" className="mb-3">
        Orders
      </Eyebrow>
      <h1 className="mb-3 text-3xl font-semibold tracking-tight">Track an order.</h1>
      <p className="mb-10 text-sm text-muted-foreground">
        Enter the order number (it starts with DX-) and the phone number you used at checkout.
      </p>
      <TrackOrderForm />
    </div>
  );
}
