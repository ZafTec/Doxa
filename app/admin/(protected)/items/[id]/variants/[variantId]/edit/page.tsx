import Link from "next/link";
import { notFound } from "next/navigation";
import { itemsApi } from "@/lib/api";
import { VariantForm } from "@/app/admin/components/variant-form";
import { eyebrowBaseClassName } from "@/app/components/ui/eyebrow";
import { textLinkClassName } from "@/app/components/ui/text-link";

export default async function EditVariantPage({
  params,
}: {
  params: Promise<{ id: string; variantId: string }>;
}) {
  const { id, variantId } = await params;
  const item = await itemsApi.details(id, { revalidate: 0 }).catch(() => null);
  const variant = item?.variants.find((v) => v.id === variantId);
  if (!item || !variant) notFound();

  return (
    <div className="max-w-lg">
      <Link
        href={`/admin/items/${id}`}
        className={eyebrowBaseClassName + " mb-6 inline-block text-muted-foreground hover:text-foreground"}
      >
        ← {item.brand}
      </Link>
      <h1 className="mb-1 text-2xl font-semibold tracking-tight">Price, stock and text</h1>
      <p className="mb-8 text-sm text-muted-foreground">
        {variant.name} ·{" "}
        <Link href={`/admin/items/${id}/variants/${variantId}/assets`} className={textLinkClassName}>
          Manage photos
        </Link>
      </p>
      <VariantForm itemId={id} variant={{ ...variant }} />
    </div>
  );
}
