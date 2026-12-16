import { loadOgPhoto, ogCard, ogFriendlyUrl, ogSize } from "@/lib/seo/og-card";
import { loadCollection } from "./data";

export const alt = "A Doxa watch collection";
export const size = ogSize;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const collection = await loadCollection(slug);
  if (!collection) return ogCard({ eyebrow: "Doxa", title: "Collections", photo: null });
  const photo = await loadOgPhoto(ogFriendlyUrl(collection.coverImage ?? undefined));
  return ogCard({
    eyebrow: "Collection",
    title: collection.name,
    detail: `${collection.itemCount} ${collection.itemCount === 1 ? "watch" : "watches"}`,
    photo,
  });
}
