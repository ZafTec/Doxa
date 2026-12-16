import { eyebrowBaseClassName } from "./eyebrow";

/**
 * Inline text link: underlined at rest with a quiet line, the line and text
 * go full ink on hover. Use for links inside sentences and short notes.
 */
export const textLinkClassName =
  "underline decoration-muted-foreground/60 underline-offset-4 transition-colors hover:text-foreground hover:decoration-foreground";

/**
 * Compact action link (pagination, "View all", row actions): the eyebrow
 * treatment, muted at rest, full ink on hover. See "Buttons have two
 * registers" in AGENTS.md.
 */
export const actionLinkClassName =
  eyebrowBaseClassName + " text-muted-foreground transition-colors hover:text-foreground";
