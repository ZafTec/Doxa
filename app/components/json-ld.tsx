import { serializeJsonLd } from "@/lib/seo/json-ld";

/** Renders one or more schema.org blocks. Nulls are skipped. */
export function JsonLd({ data }: { data: Record<string, unknown> | null | (Record<string, unknown> | null)[] }) {
  const blocks = (Array.isArray(data) ? data : [data]).filter((d): d is Record<string, unknown> => d !== null);
  if (blocks.length === 0) return null;
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(blocks.length === 1 ? blocks[0] : blocks) }}
    />
  );
}
