/**
 * The Doxa mark and wordmark as SVG strings, for places that can't render the
 * React components (generated OG images, emails). Same geometry as
 * app/components/ui/doxa-logo.tsx and public/brand/*.svg; keep them in step.
 */

export function markSvg(color: string): string {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" fill="none" stroke="${color}">` +
    `<g transform="translate(-1.25 0)">` +
    `<path d="M10 8H22A16 16 0 0 1 22 40H10Z" stroke-width="4"/>` +
    `<path d="M38.5 21.5h4v5h-4z" fill="${color}" stroke="none"/>` +
    `<path d="M22 12v3.5" stroke-width="2"/>` +
    `<path d="M22 24 15.07 20M22 24l9.53-5.5" stroke-width="2.5" stroke-linecap="square"/>` +
    `<circle cx="22" cy="24" r="2" fill="${color}" stroke="none"/>` +
    `</g></svg>`
  );
}

export function wordmarkSvg(color: string): string {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 166 40" fill="${color}">` +
    `<path d="M2.5 4H12.5A16 16 0 0 1 12.5 36H2.5Z" fill="none" stroke="${color}" stroke-width="5"/>` +
    `<circle cx="61.5" cy="20" r="16" fill="none" stroke="${color}" stroke-width="5"/>` +
    `<path d="M92 36 115.4 4H122L98.6 36ZM115.4 36 92 4H98.6L122 36Z"/>` +
    `<path d="M134 36 147.2 4H152.8L166 36H160.4L150 10.79 139.6 36Z"/>` +
    `<path d="M143.14 25h13.73v4.6h-13.73z"/>` +
    `</svg>`
  );
}

/** The lockup: the mark as the D, then OXA. Aspect ratio 166:40. */
export function logoSvg(color: string): string {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 166 40" fill="${color}">` +
    `<path d="M2.5 4H12.5A16 16 0 0 1 12.5 36H2.5Z" fill="none" stroke="${color}" stroke-width="5"/>` +
    `<path d="M29 17.5h4.5v5H29z"/>` +
    `<path d="M12.5 8.5v3.5" stroke="${color}" stroke-width="2"/>` +
    `<path d="M12.5 20 6.43 16.5M12.5 20l8.66-5" stroke="${color}" stroke-width="2.5" stroke-linecap="square"/>` +
    `<circle cx="12.5" cy="20" r="2"/>` +
    `<circle cx="61.5" cy="20" r="16" fill="none" stroke="${color}" stroke-width="5"/>` +
    `<path d="M92 36 115.4 4H122L98.6 36ZM115.4 36 92 4H98.6L122 36Z"/>` +
    `<path d="M134 36 147.2 4H152.8L166 36H160.4L150 10.79 139.6 36Z"/>` +
    `<path d="M143.14 25h13.73v4.6h-13.73z"/>` +
    `</svg>`
  );
}

/** A data: URL for an <img src>, which is how next/og takes inline SVG. */
export function svgDataUrl(svg: string): string {
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}

/** Brand colours outside the CSS theme (OG cards, manifest, theme-color). */
export const brandColors = {
  ink: "#0a0a0a",
  paper: "#fafafa",
  muted: "#a1a1aa",
  rule: "#27272a",
  light: "#ffffff",
} as const;
