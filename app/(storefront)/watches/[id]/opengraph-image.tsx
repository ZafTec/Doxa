import { itemsApi } from "@/lib/api";
import { formatPrice } from "@/lib/util/money";
import { loadOgPhoto, ogCard, ogFriendlyUrl, ogSize } from "@/lib/seo/og-card";

export const alt = "A watch at Doxa";
export const size = ogSize;
export const contentType = "image/png";

/** Share card for a product: photo, brand, name and price (from the in-stock variant). */
export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const details = await itemsApi.details(id).catch(() => null);
  if (!details) return ogCard({ eyebrow: "Doxa", title: "Watches", photo: null });

  const variant = details.variants.find((v) => v.stockQuantity > 0) ?? details.variants[0];
  const prices = details.variants.map((v) => v.price);
  const detail =
    prices.length === 0
      ? "Coming soon"
      : new Set(prices).size > 1
        ? `From ${formatPrice(Math.min(...prices))}`
        : formatPrice(prices[0]);
  const soldOut = details.variants.length > 0 && details.variants.every((v) => v.stockQuantity === 0);

  const photo = await loadOgPhoto(ogFriendlyUrl(variant?.assets[0]));
  return ogCard({
    eyebrow: details.brand,
    title: variant?.name ?? details.description,
    detail: soldOut ? `${detail} · Sold out` : detail,
    photo,
  });
}
