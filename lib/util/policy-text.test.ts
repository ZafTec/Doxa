import { describe, expect, test } from "bun:test";
import { fillPolicyTokens, parseInline, parsePolicyText, safeHref } from "./policy-text";
import { DEFAULT_POLICIES, POLICY_SLUGS, policySlugFromParam } from "@/lib/content/policies";

describe("safeHref", () => {
  test("keeps site paths, https, mailto and tel", () => {
    expect(safeHref("/help/returns")).toBe("/help/returns");
    expect(safeHref("https://example.com/a")).toBe("https://example.com/a");
    expect(safeHref("mailto:a@b.co")).toBe("mailto:a@b.co");
    expect(safeHref("tel:+251911000000")).toBe("tel:+251911000000");
  });
  test("drops scripts, protocol-relative and http links", () => {
    expect(safeHref("javascript:alert(1)")).toBeNull();
    expect(safeHref("//evil.example")).toBeNull();
    expect(safeHref("http://example.com")).toBeNull();
  });
});

describe("parseInline", () => {
  test("bold and links", () => {
    expect(parseInline("a **b** [c](/d) e")).toEqual([
      { type: "text", text: "a " },
      { type: "bold", text: "b" },
      { type: "text", text: " " },
      { type: "link", text: "c", href: "/d" },
      { type: "text", text: " e" },
    ]);
  });
  test("unsafe link becomes text", () => {
    expect(parseInline("[x](javascript:alert(1))")).toEqual([
      { type: "text", text: "x" },
      { type: "text", text: ")" },
    ]);
  });
});

describe("parsePolicyText", () => {
  test("headings, paragraphs and lists", () => {
    const blocks = parsePolicyText("## A\nline one\nline two\n\n- x\n- y\n1. one\n2. two\nafter");
    expect(blocks.map((b) => b.type)).toEqual(["h2", "p", "ul", "ol", "p"]);
    expect(blocks[1]).toEqual({ type: "p", text: [{ type: "text", text: "line one line two" }] });
  });
  test("every default policy parses into headed sections", () => {
    for (const slug of POLICY_SLUGS) {
      const blocks = parsePolicyText(DEFAULT_POLICIES[slug].body);
      expect(blocks.some((b) => b.type === "h2")).toBe(true);
    }
  });
});

describe("fillPolicyTokens", () => {
  test("uses contact details when set", () => {
    const out = fillPolicyTokens("{{deliveryArea}} {{contact}}", {
      deliveryArea: "Addis Ababa",
      contactEmail: "hi@doxa.et",
      contactPhone: "+251 911 000 000",
    });
    expect(out).toBe("Addis Ababa [+251 911 000 000](tel:+251911000000) or [hi@doxa.et](mailto:hi@doxa.et)");
  });
  test("falls back to the contact page", () => {
    expect(fillPolicyTokens("{{contact}}", { deliveryArea: "x", contactEmail: null, contactPhone: null })).toBe(
      "[our contact page](/contact)",
    );
  });
});

test("policySlugFromParam", () => {
  expect(policySlugFromParam("returns")).toBe("RETURNS");
  expect(policySlugFromParam("nope")).toBeNull();
});
