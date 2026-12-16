/**
 * URL slug for a name: "Chronograph & Sport" -> "chronograph-sport".
 * Categories have no slug column, so collection URLs are derived from the
 * name and matched back the same way (see collectionBySlug).
 */
export function slugify(name: string): string {
  return name
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function collectionPath(name: string): string {
  const slug = slugify(name);
  return slug ? `/collections/${slug}` : "/collections";
}

/** First category whose name slugs to `slug`, or undefined. */
export function findBySlug<T extends { name: string }>(rows: T[], slug: string): T | undefined {
  const wanted = slugify(decodeURIComponent(slug));
  return rows.find((row) => slugify(row.name) === wanted);
}
