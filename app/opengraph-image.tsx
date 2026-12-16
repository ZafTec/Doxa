import { ImageResponse } from "next/og";
import { siteConfig } from "@/lib/seo/config";
import { brandColors, logoSvg, svgDataUrl } from "@/lib/brand/logo-svg";

export const alt = "Doxa - Watches";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/**
 * Site-wide social-share card for every page that doesn't make its own
 * (product and collection pages do). Ink background, the logo, the tagline
 * and one rule: flat, bordered, zero radius, no gradients - DESIGN.md.
 */
export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "80px",
          backgroundColor: brandColors.ink,
        }}
      >
        <div style={{ display: "flex", alignItems: "center" }}>
          <img src={svgDataUrl(logoSvg(brandColors.paper))} width={540} height={130} alt="Doxa" />
        </div>
        <div style={{ display: "flex", marginTop: 48, fontSize: 36, fontWeight: 500, color: brandColors.muted }}>
          {siteConfig.tagline}
        </div>
        <div
          style={{
            display: "flex",
            position: "absolute",
            left: 80,
            right: 80,
            bottom: 80,
            height: 1,
            backgroundColor: brandColors.rule,
          }}
        />
      </div>
    ),
    { ...size },
  );
}
