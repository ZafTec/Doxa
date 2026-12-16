import { describe, expect, test } from "bun:test";
import { pageMetadata } from "./metadata";
import { siteConfig } from "./config";

describe("pageMetadata", () => {
  test("canonical, og and twitter all point at the page", () => {
    const meta = pageMetadata({ title: "FAQ", description: "Answers.", path: "/help/faq" });
    expect(meta.alternates?.canonical).toBe(`${siteConfig.url}/help/faq`);
    expect(meta.openGraph?.url).toBe(`${siteConfig.url}/help/faq`);
    expect(meta.openGraph?.title).toBe("FAQ | Doxa");
    expect(meta.description).toBe("Answers.");
    expect(meta.robots).toEqual({ index: true, follow: true });
  });

  test("falls back to the site description and the site card", () => {
    const meta = pageMetadata({ title: "About", path: "/about" });
    expect(meta.description).toBe(siteConfig.description);
    expect(JSON.stringify(meta.openGraph)).toContain("/opengraph-image");
  });

  test("noindex keeps links followed", () => {
    const meta = pageMetadata({ title: "Checkout", path: "/checkout", noindex: true });
    expect(meta.robots).toMatchObject({ index: false, follow: true });
  });

  test("ownImage leaves images to the route's opengraph-image", () => {
    const meta = pageMetadata({ title: "X", path: "/x", ownImage: true });
    expect(JSON.stringify(meta.openGraph)).not.toContain("images");
    expect(JSON.stringify(meta.twitter)).not.toContain("images");
  });
});
