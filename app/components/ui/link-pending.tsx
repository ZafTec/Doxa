"use client";

import { useLinkStatus } from "next/link";

/**
 * A thin line that draws itself across the bottom of a link while its page
 * loads, so a tap on a slow connection shows it landed. Must sit inside a
 * <Link>. It waits 120ms before showing, so fast navigations never flash it.
 */
export function LinkPending({ className = "" }: { className?: string }) {
  const { pending } = useLinkStatus();
  return (
    <span
      aria-hidden
      data-pending={pending || undefined}
      className={"link-pending pointer-events-none absolute inset-x-0 bottom-0 h-0.5 bg-accent " + className}
    />
  );
}
