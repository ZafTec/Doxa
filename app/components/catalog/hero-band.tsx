import Link from "next/link";
import { itemsApi } from "@/lib/api";
import { cachedStoreSettings } from "@/lib/server/catalog";
import { deliveryFeeFor } from "@/lib/util/delivery";
import { defaultVariant } from "@/lib/util/item";
import { paymentSummary } from "@/lib/util/store-copy";
import { buttonVariants } from "../ui/button";
import { LoadingRegion, Skeleton } from "../ui/skeleton";
import { HeroTicket, type HeroWatch } from "./hero-ticket";

const HERO_WATCHES = 4;

/** Home hero, priced from the live catalog and store settings. */
export async function HeroBand() {
  const [result, settings] = await Promise.all([
    itemsApi.list({ pageSize: 24 }).catch(() => null),
    cachedStoreSettings().catch(() => null),
  ]);

  const watches: HeroWatch[] = [];
  for (const item of result?.data ?? []) {
    const variant = defaultVariant(item);
    const image = variant?.assets[0]?.url;
    if (!settings || !variant || !image || variant.stockQuantity <= 0) continue;
    watches.push({
      id: item.id,
      brand: item.brand,
      name: variant.name,
      price: variant.price,
      deliveryFee: deliveryFeeFor(settings, variant.price),
      image,
      isDemo: item.isDemo,
    });
    if (watches.length === HERO_WATCHES) break;
  }

  if (!settings || watches.length === 0) return <PlainHero />;

  return <HeroTicket watches={watches} deliveryArea={settings.deliveryArea} payment={paymentSummary(settings)} />;
}

/** Nothing to price (empty or unreachable catalog): say so without inventing a watch. */
function PlainHero() {
  return (
    <section className="w-full border-b border-border">
      <div className="mx-auto max-w-[1440px] px-6 py-16 md:px-12 lg:px-20">
        <h1 className="mb-6 max-w-2xl text-4xl font-semibold leading-[1.05] tracking-[-0.02em] sm:text-5xl">
          The whole price, before you order.
        </h1>
        <Link href="/collections" className={buttonVariants({ variant: "primary", size: "lg" })}>
          Browse collections
        </Link>
      </div>
    </section>
  );
}

export function HeroSkeleton() {
  return (
    <LoadingRegion label="Loading featured watches">
      <Skeleton className="h-[640px] w-full lg:h-[620px]" />
    </LoadingRegion>
  );
}
