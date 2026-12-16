import { expect, test } from "bun:test";
import { ogFriendlyUrl } from "./og-card";

test("asks unsplash for a jpeg", () => {
  const url = ogFriendlyUrl("https://images.unsplash.com/photo-1?w=1200&q=80");
  expect(url).toContain("fm=jpg");
  expect(url).toContain("w=900");
});

test("leaves other hosts alone and drops junk", () => {
  expect(ogFriendlyUrl("https://x.public.blob.vercel-storage.com/a.jpg")).toBe("https://x.public.blob.vercel-storage.com/a.jpg");
  expect(ogFriendlyUrl("not a url")).toBeUndefined();
  expect(ogFriendlyUrl(undefined)).toBeUndefined();
});
