import type { ComponentPropsWithoutRef, ReactNode } from "react";

/**
 * A grey block standing in for content that's still loading. Flat and
 * square like everything else; a soft light sweeps across it (static under
 * prefers-reduced-motion, see `.skeleton` in globals.css). Size it with
 * width/height utilities to match what it replaces.
 */
export function Skeleton({ className = "", ...props }: ComponentPropsWithoutRef<"div">) {
  return <div aria-hidden className={"skeleton bg-muted " + className} {...props} />;
}

/** A line of text: an 11px eyebrow, a body line or a heading, by height. */
export function SkeletonText({
  className = "",
  size = "body",
}: {
  className?: string;
  size?: "eyebrow" | "body" | "title" | "headline";
}) {
  const h = { eyebrow: "h-2.5", body: "h-3.5", title: "h-6", headline: "h-8" }[size];
  return <Skeleton className={`${h} ${className}`} />;
}

/**
 * Wraps a page's skeleton so assistive tech hears one "Loading" instead of
 * a pile of empty boxes. Everything inside is hidden from it.
 */
export function LoadingRegion({
  label = "Loading",
  className = "",
  children,
}: {
  label?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div role="status" aria-live="polite" aria-busy="true" className={"skeleton-fade " + className}>
      <span className="sr-only">{label}…</span>
      <div aria-hidden>{children}</div>
    </div>
  );
}
