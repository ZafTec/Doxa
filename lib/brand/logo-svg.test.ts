import { describe, expect, test } from "bun:test";
import { markSvg, svgDataUrl, wordmarkSvg } from "./logo-svg";

describe("logo svg strings", () => {
  test("carry the requested colour and parse as svg", () => {
    for (const svg of [markSvg("#123456"), wordmarkSvg("#123456")]) {
      expect(svg.startsWith("<svg")).toBe(true);
      expect(svg.endsWith("</svg>")).toBe(true);
      expect(svg).toContain("#123456");
    }
  });

  test("data url round trips", () => {
    const url = svgDataUrl(markSvg("#000"));
    expect(url.startsWith("data:image/svg+xml;base64,")).toBe(true);
    const decoded = Buffer.from(url.split(",")[1], "base64").toString();
    expect(decoded).toBe(markSvg("#000"));
  });
});
