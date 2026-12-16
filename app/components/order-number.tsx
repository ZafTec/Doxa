import { CopyButton } from "@/app/components/copy-button";
import { Eyebrow } from "@/app/components/ui/eyebrow";

/**
 * The order number as the thing to keep: large, monospace, one tap to copy.
 * Shoppers read it out over the phone and type it into Track an order.
 */
export function OrderNumberHero({
  number,
  note,
  copyLink = false,
  className = "",
}: {
  number: string;
  /** One line under the number on why it matters. */
  note?: React.ReactNode;
  /** Also offer "Copy link" for the current page. */
  copyLink?: boolean;
  className?: string;
}) {
  return (
    <section aria-labelledby="order-number-label" className={"border border-border p-6 md:p-8 " + className}>
      <Eyebrow as="h2" id="order-number-label" className="mb-3 block">
        Your order number
      </Eyebrow>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="font-mono text-4xl font-semibold tracking-[0.08em] select-all md:text-5xl">{number}</p>
        <div className="flex flex-wrap gap-2">
          <CopyButton value={number} label="Copy number" ariaLabel={`Copy order number ${number}`} />
          {copyLink && <CopyButton label="Copy link" copiedLabel="Link copied" variant="ghost" />}
        </div>
      </div>
      {note && <p className="mt-4 max-w-[60ch] text-sm text-muted-foreground">{note}</p>}
    </section>
  );
}
