/**
 * The Doxa logo. Drawn, not typeset, so it looks the same everywhere (no
 * font loading, no fallback metrics) and follows the theme through
 * `currentColor`. Master files live in public/brand/ (see docs/brand.md).
 *
 * - Mark: a "D" drawn as a watch case - flat left side, round right side,
 *   crown at 3 o'clock, hands at 10:10 like The Doxa Face's calm pose.
 * - Wordmark: geometric caps with even stroke weight and wide spacing.
 * - Lockup (DoxaLogo): the mark takes the place of the D, reading D-O-X-A.
 */

type SvgProps = { className?: string; title?: string };

/** Square mark. Content is centred in a 48 x 48 box. */
export function DoxaMark({ className = "", title }: SvgProps) {
  return (
    <svg
      viewBox="0 0 48 48"
      className={className}
      fill="none"
      stroke="currentColor"
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <g transform="translate(-1.25 0)">
        <path d="M10 8H22A16 16 0 0 1 22 40H10Z" strokeWidth="4" />
        <path d="M38.5 21.5h4v5h-4z" fill="currentColor" stroke="none" />
        <path d="M22 12v3.5" strokeWidth="2" />
        <path d="M22 24 15.07 20M22 24l9.53-5.5" strokeWidth="2.5" strokeLinecap="square" />
        <circle cx="22" cy="24" r="2" fill="currentColor" stroke="none" />
      </g>
    </svg>
  );
}

/** "DOXA" wordmark. Aspect ratio 166:40. */
export function DoxaWordmark({ className = "", title }: SvgProps) {
  return (
    <svg
      viewBox="0 0 166 40"
      className={className}
      fill="currentColor"
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <path d="M2.5 4H12.5A16 16 0 0 1 12.5 36H2.5Z" fill="none" stroke="currentColor" strokeWidth="5" />
      <circle cx="61.5" cy="20" r="16" fill="none" stroke="currentColor" strokeWidth="5" />
      <path d="M92 36 115.4 4H122L98.6 36ZM115.4 36 92 4H98.6L122 36Z" />
      <path d="M134 36 147.2 4H152.8L166 36H160.4L150 10.79 139.6 36Z" />
      <path d="M143.14 25h13.73v4.6h-13.73z" />
    </svg>
  );
}

/**
 * The logo lockup: the mark stands in for the D, so it reads D-O-X-A with
 * the watch case as the first letter. One SVG, aspect ratio 166:40, the
 * case drawn on the wordmark's D outline at the same stroke weight.
 * `size` sets the cap height.
 */
export function DoxaLogo({
  size = "md",
  className = "",
}: {
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const h = { sm: "h-5", md: "h-6", lg: "h-9" }[size];
  return (
    <span className={"inline-flex items-center text-foreground " + className}>
      <svg viewBox="0 0 166 40" className={`${h} w-auto`} fill="currentColor" aria-hidden>
        {/* D: the watch case - flat left side, round right side, crown at 3,
            12 o'clock index, hands at 10:10. */}
        <path d="M2.5 4H12.5A16 16 0 0 1 12.5 36H2.5Z" fill="none" stroke="currentColor" strokeWidth="5" />
        <path d="M29 17.5h4.5v5H29z" />
        <path d="M12.5 8.5v3.5" stroke="currentColor" strokeWidth="2" />
        <path d="M12.5 20 6.43 16.5M12.5 20l8.66-5" stroke="currentColor" strokeWidth="2.5" strokeLinecap="square" />
        <circle cx="12.5" cy="20" r="2" />
        {/* OXA */}
        <circle cx="61.5" cy="20" r="16" fill="none" stroke="currentColor" strokeWidth="5" />
        <path d="M92 36 115.4 4H122L98.6 36ZM115.4 36 92 4H98.6L122 36Z" />
        <path d="M134 36 147.2 4H152.8L166 36H160.4L150 10.79 139.6 36Z" />
        <path d="M143.14 25h13.73v4.6h-13.73z" />
      </svg>
      <span className="sr-only">Doxa</span>
    </span>
  );
}
