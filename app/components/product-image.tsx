import Image from "next/image";
import { fallbackPlaceholder } from "@/lib/placeholders/watches";
import { canOptimizeImage } from "@/lib/util/image";

/**
 * Square product image slot. Prefers a real asset URL; otherwise renders
 * a Stitch-generated placeholder image so the catalog/PDP stay visually
 * complete in dev. Brand initial only renders as a last-resort tint over
 * the placeholder.
 *
 * Images on hosts next.config.ts allows go through the optimizer (sized
 * AVIF/WebP); anything else is served as-is (lib/util/image.ts).
 */
export function ProductImage({
  brand,
  src,
  alt,
  priority,
  className = "",
  placeholderKey,
  sizes = "(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw",
}: {
  brand: string;
  src?: string;
  alt?: string;
  priority?: boolean;
  className?: string;
  /** Stable id used to pick a deterministic placeholder when `src` is missing. */
  placeholderKey?: string;
  /** Rendered width hint for the optimizer; the default fits the catalog grid. */
  sizes?: string;
}) {
  const resolved = src ?? fallbackPlaceholder(placeholderKey ?? brand);
  const fallbackAlt = alt ?? `${brand} watch`;

  return (
    <div
      className={
        "relative flex aspect-square items-center justify-center overflow-hidden bg-muted " +
        className
      }
    >
      <Image
        src={resolved}
        alt={fallbackAlt}
        fill
        sizes={sizes}
        className="object-contain p-[8%]"
        priority={priority}
        unoptimized={!canOptimizeImage(resolved)}
      />
    </div>
  );
}
