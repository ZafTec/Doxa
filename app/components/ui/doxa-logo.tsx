/**
 * The Doxa logo. Drawn, not typeset, so it looks the same everywhere (no
 * font loading, no fallback metrics) and follows the theme through
 * `currentColor`. Master files live in public/brand/ (see docs/brand.md).
 *
 * - Mark: a "D" drawn as a watch case - flat left side, round right side,
 *   crown at 3 o'clock, hands at 10:10 like The Doxa Face's calm pose.
 * - Wordmark: geometric caps with even stroke weight and wide spacing.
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
 * Mark and wordmark side by side. `size` sets the mark height; the
 * wordmark follows at the cap height that lines up with the mark's case.
 */
export function DoxaLogo({
  size = "md",
  className = "",
  showMark = true,
}: {
  size?: "sm" | "md" | "lg";
  className?: string;
  showMark?: boolean;
}) {
  const mark = { sm: "size-6", md: "size-8", lg: "size-12" }[size];
  const word = { sm: "h-3.5", md: "h-[18px]", lg: "h-[27px]" }[size];
  return (
    <span className={"inline-flex items-center gap-2 text-foreground " + className}>
      {showMark && <DoxaMark className={mark} />}
      <DoxaWordmark className={`${word} w-auto`} />
      <span className="sr-only">Doxa</span>
    </span>
  );
}
