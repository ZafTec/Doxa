import { describe, expect, test } from "bun:test";
import { collectionPath, findBySlug, slugify } from "./slug";

describe("slugify", () => {
  test("lowercases and joins words with dashes", () => {
    expect(slugify("Chronograph")).toBe("chronograph");
    expect(slugify("  Dress  Watches ")).toBe("dress-watches");
    expect(slugify("Field & Dive")).toBe("field-and-dive");
    expect(slugify("Montre élégante")).toBe("montre-elegante");
  });

  test("collection paths", () => {
    expect(collectionPath("Everyday")).toBe("/collections/everyday");
    expect(collectionPath("!!!")).toBe("/collections");
  });

  test("finds the category for a slug", () => {
    const rows = [{ name: "Everyday" }, { name: "Field & Dive" }];
    expect(findBySlug(rows, "field-and-dive")?.name).toBe("Field & Dive");
    expect(findBySlug(rows, "Everyday")?.name).toBe("Everyday");
    expect(findBySlug(rows, "nope")).toBeUndefined();
  });
});
