import { expect, test } from "bun:test";
import { canOptimizeImage } from "./image";

test("listed hosts and local files are optimized", () => {
  expect(canOptimizeImage("https://abc.public.blob.vercel-storage.com/x.jpg", "")).toBe(true);
  expect(canOptimizeImage("https://images.unsplash.com/photo-1", "")).toBe(true);
  expect(canOptimizeImage("/icons/icon-192.png", "")).toBe(true);
  expect(canOptimizeImage("https://assets.example.com/a.png", "assets.example.com")).toBe(true);
});

test("unknown hosts, http and junk are served as-is", () => {
  expect(canOptimizeImage("https://evil.example.com/a.png", "")).toBe(false);
  expect(canOptimizeImage("http://images.unsplash.com/photo-1", "")).toBe(false);
  expect(canOptimizeImage("nope", "")).toBe(false);
  expect(canOptimizeImage(undefined, "")).toBe(false);
});
