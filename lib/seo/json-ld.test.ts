/* eslint-disable @typescript-eslint/no-explicit-any -- loose reads of JSON-LD objects in assertions */
import { describe, expect, test } from "bun:test";
import type { ItemDetails } from "@/lib/api/endpoints/types";
import {
  breadcrumbJsonLd,
  collectionJsonLd,
  organizationJsonLd,
  productJsonLd,
  serializeJsonLd,
  websiteJsonLd,
} from "./json-ld";
import { siteConfig } from "./config";

const base = siteConfig.url;

const details: ItemDetails = {
  id: "item-1",
  brand: "Acme",
  description: "A watch.",
  isDemo: false,
  category: { id: "c1", name: "Dress" } as ItemDetails["category"],
  variants: [
    { id: "v1", color: "Black", stockQuantity: 0, price: 1250000, name: "Field 38", description: "Black dial.", assets: ["https://x/a.jpg"] },
    { id: "v2", color: "Silver", stockQuantity: 4, price: 1390000, name: "Field 38", description: "Silver dial.", assets: ["https://x/b.jpg", "https://x/a.jpg"] },
  ],
};

describe("productJsonLd", () => {
  test("one offer per variant with price range and stock", () => {
    const json = productJsonLd(details, "/watches/item-1") as Record<string, any>;
    expect(json["@type"]).toBe("Product");
    expect(json.name).toBe("Acme Field 38");
    expect(json.description).toBe("Silver dial.");
    expect(json.image).toEqual(["https://x/a.jpg", "https://x/b.jpg"]);
    expect(json.offers["@type"]).toBe("AggregateOffer");
    expect(json.offers.lowPrice).toBe("12500.00");
    expect(json.offers.highPrice).toBe("13900.00");
    expect(json.offers.priceCurrency).toBe("ETB");
    expect(json.offers.availability).toBe("https://schema.org/InStock");
    expect(json.offers.offers[0].availability).toBe("https://schema.org/OutOfStock");
    expect(json.offers.offers[1].url).toBe(`${base}/watches/item-1`);
  });

  test("a single variant is a plain Offer", () => {
    const json = productJsonLd({ ...details, variants: [details.variants[0]] }, "/watches/item-1") as Record<string, any>;
    expect(json.offers["@type"]).toBe("Offer");
    expect(json.offers.availability).toBe("https://schema.org/OutOfStock");
  });

  test("nothing for an item with no variants", () => {
    expect(productJsonLd({ ...details, variants: [] }, "/watches/item-1")).toBeNull();
  });
});

describe("site blocks", () => {
  test("organization only lists contact details that are set", () => {
    expect(organizationJsonLd(null)).not.toHaveProperty("contactPoint");
    const org = organizationJsonLd({ contactEmail: "hi@doxa.test", contactPhone: " " }) as Record<string, any>;
    expect(org.contactPoint.email).toBe("hi@doxa.test");
    expect(org.contactPoint).not.toHaveProperty("telephone");
    expect(org.logo).toBe(`${base}/icons/icon-512.png`);
  });

  test("website search action uses the catalog search", () => {
    const site = websiteJsonLd() as Record<string, any>;
    expect(site.potentialAction.target.urlTemplate).toBe(`${base}/?q={search_term_string}`);
  });

  test("breadcrumbs are absolute and numbered", () => {
    const crumbs = breadcrumbJsonLd(
      [{ label: "Watches", href: "/" }, { label: "Dress", href: "/collections/dress" }, { label: "Field 38" }],
      "/watches/item-1",
    ) as Record<string, any>;
    expect(crumbs.itemListElement.map((c: any) => c.position)).toEqual([1, 2, 3]);
    expect(crumbs.itemListElement[2].item).toBe(`${base}/watches/item-1`);
    expect(crumbs.itemListElement[1].item).toBe(`${base}/collections/dress`);
  });

  test("collection lists watches in order", () => {
    const json = collectionJsonLd({
      name: "Dress",
      description: "Dress watches",
      path: "/collections/dress",
      items: [{ id: "a", brand: "Acme", description: "d", itemVariants: [{ name: "One" }] as any }],
    }) as Record<string, any>;
    expect(json.mainEntity.itemListElement[0]).toMatchObject({ position: 1, url: `${base}/watches/a`, name: "Acme One" });
  });

  test("serializer escapes script breakouts", () => {
    expect(serializeJsonLd({ name: "</script><b>" })).not.toContain("</script>");
  });
});
