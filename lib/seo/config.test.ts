import { expect, test } from "bun:test";
import { resolveSiteUrl } from "./config";

test("explicit site URL wins", () => {
  expect(resolveSiteUrl({ NEXT_PUBLIC_SITE_URL: "https://doxa.et/", VERCEL_PROJECT_PRODUCTION_URL: "doxa-pi.vercel.app" })).toBe(
    "https://doxa.et",
  );
});

test("falls back to Vercel's production domain", () => {
  expect(resolveSiteUrl({ VERCEL_PROJECT_PRODUCTION_URL: "shop.example.com" })).toBe("https://shop.example.com");
  expect(resolveSiteUrl({ NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL: "a.example.com" })).toBe("https://a.example.com");
});

test("localhost when nothing is set", () => {
  expect(resolveSiteUrl({})).toBe("http://localhost:3000");
});
