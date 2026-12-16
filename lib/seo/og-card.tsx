/* eslint-disable @next/next/no-img-element -- next/og draws <img>, next/image does not apply */
import { ImageResponse } from "next/og";
import { brandColors, markSvg, svgDataUrl, wordmarkSvg } from "@/lib/brand/logo-svg";

export const ogSize = { width: 1200, height: 630 };

/**
 * Loads a remote photo as a data URL for next/og, which only draws PNG and
 * JPEG. Anything else, a slow host or a failure gives null and the card is
 * drawn without the photo rather than failing the whole image.
 */
export async function loadOgPhoto(url: string | undefined, timeoutMs = 4000): Promise<string | null> {
  if (!url) return null;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
    if (!res.ok) return null;
    const type = (res.headers.get("content-type") ?? "").split(";")[0].trim();
    if (type !== "image/png" && type !== "image/jpeg") return null;
    const bytes = Buffer.from(await res.arrayBuffer());
    if (bytes.length > 4_000_000) return null;
    return `data:${type};base64,${bytes.toString("base64")}`;
  } catch {
    return null;
  }
}

/** Unsplash serves WebP by default; ask for a JPEG that next/og can draw. */
export function ogFriendlyUrl(url: string | undefined): string | undefined {
  if (!url) return url;
  try {
    const u = new URL(url);
    if (u.hostname === "images.unsplash.com") {
      u.searchParams.set("fm", "jpg");
      u.searchParams.set("w", "900");
      return u.toString();
    }
    return url;
  } catch {
    return undefined;
  }
}

/**
 * Share card for a product or a collection: logo top left, a label, the
 * name, one detail line (price or count), and the photo on the right.
 * Same rules as the site: ink, one rule line, zero radius, no gradients.
 */
export function ogCard({ eyebrow, title, detail, photo }: { eyebrow: string; title: string; detail?: string; photo: string | null }) {
  const titleSize = title.length > 34 ? 52 : title.length > 22 ? 64 : 76;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", backgroundColor: brandColors.ink }}>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: photo ? 640 : 1200, padding: 72 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <img src={svgDataUrl(markSvg(brandColors.paper))} width={56} height={56} alt="" />
            <img src={svgDataUrl(wordmarkSvg(brandColors.paper))} width={116} height={28} alt="" />
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontSize: 24, fontWeight: 500, letterSpacing: 3, textTransform: "uppercase", color: brandColors.muted }}>
              {eyebrow}
            </div>
            <div style={{ display: "flex", marginTop: 16, fontSize: titleSize, fontWeight: 600, lineHeight: 1.05, color: brandColors.paper }}>
              {title}
            </div>
            {detail && (
              <div style={{ display: "flex", marginTop: 28, fontSize: 34, fontWeight: 500, color: brandColors.paper }}>{detail}</div>
            )}
          </div>
          <div style={{ display: "flex", height: 1, backgroundColor: brandColors.rule }} />
        </div>
        {photo && (
          <div
            style={{
              display: "flex",
              width: 560,
              height: 630,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: brandColors.light,
              borderLeft: `1px solid ${brandColors.rule}`,
            }}
          >
            <img src={photo} width={560} height={630} style={{ objectFit: "cover" }} alt="" />
          </div>
        )}
      </div>
    ),
    { ...ogSize },
  );
}
