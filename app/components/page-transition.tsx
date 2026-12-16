"use client";

import { ViewTransition } from "react";
import { usePathname } from "next/navigation";

/**
 * Animates the page body between routes. Keyed by pathname, so a new route
 * exits the old page and enters the new one; query-only changes (filters,
 * pagination) are left to the catalog's own transition.
 *
 * Links tag their navigation with a transition type (see DESIGN.md Motion):
 *   nav-forward - deeper in (card to product, bag to checkout): slides left
 *   nav-back    - back up (breadcrumbs, previous page): slides right
 *   no type     - sideways moves (header links, browser back): a quick fade
 * The product image morph runs on top: named elements leave the page
 * snapshot and fly on their own. The header is anchored (globals.css).
 */
const types = { "nav-forward": "nav-forward", "nav-back": "nav-back", default: "page-fade" };

export function PageTransition({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <ViewTransition key={pathname} enter={types} exit={types} default="none">
      {children}
    </ViewTransition>
  );
}
