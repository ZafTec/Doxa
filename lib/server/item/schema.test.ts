import { describe, expect, it } from "bun:test";
import { getItemQuerySchema } from "./schema";
import { buildItemFilters } from "./service";

describe("item list query", () => {
  it("splits comma-separated filters and coerces paging", () => {
    const query = getItemQuerySchema.parse({
      brand: "Tudor, Doxa",
      category: "Dive",
      pageNumber: "2",
      pageSize: "9",
    });

    expect(query).toEqual({ brand: ["Tudor", "Doxa"], category: ["Dive"], pageNumber: 2, pageSize: 9 });
    expect(buildItemFilters(query)).toEqual({
      brand: { in: ["Tudor", "Doxa"] },
      category: { name: { in: ["Dive"] } },
    });
  });

  it("rejects a negative page and an oversized page", () => {
    expect(getItemQuerySchema.safeParse({ pageNumber: "-1" }).success).toBe(false);
    expect(getItemQuerySchema.safeParse({ pageSize: "1000" }).success).toBe(false);
  });

  it("applies no filters when none are given", () => {
    expect(buildItemFilters(getItemQuerySchema.parse({}))).toEqual({});
  });
});
