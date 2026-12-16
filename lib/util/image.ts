/**
 * Whether next/image may optimize (resize, convert to AVIF/WebP) an image.
 * Only hosts listed in next.config.ts `images.remotePatterns` can go through
 * the optimizer; anything else (an old asset on a host we no longer list)
 * is served as-is instead of breaking with a 400. Keep the two lists in step.
 */
const OPTIMIZABLE_HOSTS = [
  /\.public\.blob\.vercel-storage\.com$/,
  /^images\.unsplash\.com$/,
  /^storage\.zaftech\.co$/,
  /^res\.cloudinary\.com$/,
  /^lh3\.googleusercontent\.com$/,
  /^contribution\.usercontent\.google\.com$/,
];

export function canOptimizeImage(src: string | undefined, assetHost = process.env.NEXT_PUBLIC_ASSET_HOST): boolean {
  if (!src) return false;
  if (src.startsWith("/")) return true;
  try {
    const { protocol, hostname } = new URL(src);
    if (protocol !== "https:") return false;
    if (assetHost && hostname === assetHost) return true;
    return OPTIMIZABLE_HOSTS.some((re) => re.test(hostname));
  } catch {
    return false;
  }
}
