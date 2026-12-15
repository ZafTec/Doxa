import type { NextConfig } from "next";

type RemotePattern = NonNullable<NonNullable<NextConfig["images"]>["remotePatterns"]>[number];

/**
 * Product images are served from the public base URL of the asset bucket
 * (ASSET_PUBLIC_BASE_URL, e.g. an R2 public bucket or custom domain). Its
 * host is allowed for next/image and exposed to the browser so the admin
 * asset manager knows which images it can optimize.
 */
function assetPattern(): { pattern: RemotePattern; host: string } | null {
  const raw = process.env.ASSET_PUBLIC_BASE_URL;
  if (!raw) return null;
  try {
    const url = new URL(raw);
    const basePath = url.pathname.replace(/\/$/, "");
    return {
      host: url.hostname,
      pattern: {
        protocol: url.protocol === "http:" ? "http" : "https",
        hostname: url.hostname,
        ...(url.port ? { port: url.port } : {}),
        pathname: `${basePath}/**`,
      },
    };
  } catch {
    return null;
  }
}

const asset = assetPattern();

const nextConfig: NextConfig = {
  // Vercel builds its own output; the Docker image (see Dockerfile) asks for
  // a minimal self-contained server bundle instead.
  output: process.env.NEXT_OUTPUT === "standalone" ? "standalone" : undefined,
  env: {
    NEXT_PUBLIC_ASSET_HOST: asset?.host ?? "",
  },
  experimental: {
    viewTransition: true,
  },
  images: {
    remotePatterns: [
      ...(asset ? [asset.pattern] : []),
      // Vercel Blob public store (product image uploads on Vercel).
      { protocol: "https", hostname: "*.public.blob.vercel-storage.com", pathname: "/**" },
      // Demo catalog stock photos (Unsplash License, see docs/demo-data.md).
      { protocol: "https", hostname: "images.unsplash.com", pathname: "/**" },
      // The existing MinIO bucket, so images uploaded before the move keep rendering.
      { protocol: "https", hostname: "storage.zaftech.co", pathname: "/doxa-assets/**" },
      // Legacy seed data predating object storage. TODO: drop once all
      // Asset rows have been backfilled with real storage keys.
      { protocol: "https", hostname: "res.cloudinary.com", pathname: "/**" },
      { protocol: "https", hostname: "lh3.googleusercontent.com", pathname: "/**" },
      { protocol: "https", hostname: "contribution.usercontent.google.com", pathname: "/**" },
    ],
  },
};

export default nextConfig;
