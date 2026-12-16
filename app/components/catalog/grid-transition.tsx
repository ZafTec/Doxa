"use client";

import { ViewTransition } from "react";

/**
 * Same place, different content: when `viewKey` (filters, search, page)
 * changes. When filters, search or the page number
 * change, the grid crossfades (or slides with the pagination direction)
 * while the header, hero and filter row stay put. Watches present in both
 * grids keep their image name and glide to their new slot.
 */
const types = { "nav-forward": "grid-forward", "nav-back": "grid-back", default: "grid-swap" };

export function GridTransition({ viewKey, children }: { viewKey: string; children: React.ReactNode }) {
  return (
    <ViewTransition key={viewKey} enter={types} exit={types} default="none">
      <div>{children}</div>
    </ViewTransition>
  );
}
