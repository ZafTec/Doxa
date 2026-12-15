import type { StoreSettingsDto } from "@/lib/server/settings/dto";
import { deliveryFeeFor } from "@/lib/server/settings/service";
import type { OrderLineInput } from "./schema";

export type VariantForPricing = {
  id: string;
  itemId: string;
  name: string;
  color: string;
  price: number;
  stockQuantity: number;
  item: { brand: string };
  assets: Array<{ url: string }>;
};

export type QuoteLine = {
  variantId: string;
  itemId: string | null;
  brand: string;
  name: string;
  color: string;
  image: string | null;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  available: number;
  /** null when the line can be bought as asked. */
  problem: "missing" | "out_of_stock" | "not_enough_stock" | null;
};

export type Quote = {
  lines: QuoteLine[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  currency: "ETB";
  ok: boolean;
};

/**
 * Prices a bag from database rows (never from what the browser says), merges
 * duplicate lines and flags anything that can't be bought.
 */
export function priceLines(
  requested: OrderLineInput[],
  variants: VariantForPricing[],
  settings: Pick<StoreSettingsDto, "deliveryFee" | "freeDeliveryThreshold">,
): Quote {
  const merged = new Map<string, number>();
  for (const line of requested) merged.set(line.variantId, (merged.get(line.variantId) ?? 0) + line.quantity);

  const byId = new Map(variants.map((v) => [v.id, v]));
  const lines: QuoteLine[] = [...merged].map(([variantId, quantity]) => {
    const v = byId.get(variantId);
    if (!v) {
      return {
        variantId,
        itemId: null,
        brand: "",
        name: "No longer available",
        color: "",
        image: null,
        unitPrice: 0,
        quantity,
        lineTotal: 0,
        available: 0,
        problem: "missing",
      };
    }
    const problem =
      v.stockQuantity <= 0 ? "out_of_stock" : v.stockQuantity < quantity ? "not_enough_stock" : null;
    return {
      variantId,
      itemId: v.itemId,
      brand: v.item.brand,
      name: v.name,
      color: v.color,
      image: v.assets[0]?.url ?? null,
      unitPrice: v.price,
      quantity,
      lineTotal: v.price * quantity,
      available: Math.max(0, v.stockQuantity),
      problem,
    };
  });

  const subtotal = lines.reduce((sum, l) => (l.problem === "missing" ? sum : sum + l.lineTotal), 0);
  const deliveryFee = deliveryFeeFor(settings, subtotal);
  return {
    lines,
    subtotal,
    deliveryFee,
    total: subtotal + deliveryFee,
    currency: "ETB",
    ok: lines.length > 0 && lines.every((l) => l.problem === null),
  };
}
