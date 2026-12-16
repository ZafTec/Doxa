import Link from "next/link";
import { storeAdminApi } from "@/lib/api/endpoints/store-admin";
import { MESSAGE_STATUS_LABELS } from "@/lib/content/messages";
import { ORDER_STATUS_LABELS, type OrderStatus } from "@/lib/content/commerce";
import { Card } from "@/app/components/ui/card";
import { Eyebrow, eyebrowBaseClassName } from "@/app/components/ui/eyebrow";
import { buttonVariants } from "@/app/components/ui/button";
import { MessageActions } from "./message-actions";
import { textLinkClassName } from "@/app/components/ui/text-link";

const when = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Addis_Ababa" });

export default async function AdminMessagePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const m = await storeAdminApi.message(id);

  const quoted = m.message
    .split("\n")
    .map((l) => `> ${l}`)
    .join("\n");
  const replyHref =
    `mailto:${encodeURIComponent(m.email)}` +
    `?subject=${encodeURIComponent(`Re: ${m.subject}${m.orderNumber ? ` (${m.orderNumber})` : ""}`)}` +
    `&body=${encodeURIComponent(`Hi ${m.name.split(" ")[0]},\n\n\n\nOn ${when(m.createdAt)} you wrote:\n${quoted}`)}`;

  return (
    <div className="max-w-[760px] space-y-8">
      <Link href="/admin/messages" className={eyebrowBaseClassName + " text-muted-foreground hover:text-foreground"}>
        ← Messages
      </Link>

      <div>
        <Eyebrow className="mb-2">{MESSAGE_STATUS_LABELS[m.status]}</Eyebrow>
        <h1 className="mb-1 text-2xl font-semibold tracking-tight">{m.subject}</h1>
        <p className="text-sm text-muted-foreground">
          {m.name} · {m.email} · {when(m.createdAt)}
        </p>
      </div>

      <Card className="whitespace-pre-line text-sm leading-relaxed">{m.message}</Card>

      <dl className="grid gap-4 text-sm sm:grid-cols-3">
        <div>
          <dt className={eyebrowBaseClassName + " mb-1 text-muted-foreground"}>Order</dt>
          <dd>
            {m.order ? (
              <Link href={`/admin/orders/${m.order.id}`} className={textLinkClassName}>
                {m.order.number} · {ORDER_STATUS_LABELS[m.order.status as OrderStatus] ?? m.order.status}
              </Link>
            ) : m.orderNumber ? (
              <span>{m.orderNumber} <span className="text-muted-foreground">(no such order)</span></span>
            ) : (
              <span className="text-muted-foreground">None given</span>
            )}
          </dd>
        </div>
        <div>
          <dt className={eyebrowBaseClassName + " mb-1 text-muted-foreground"}>Newsletter</dt>
          <dd>{m.newsletterOptIn ? "Ticked the sign-up box" : <span className="text-muted-foreground">No</span>}</dd>
        </div>
        <div>
          <dt className={eyebrowBaseClassName + " mb-1 text-muted-foreground"}>Replied</dt>
          <dd>
            {m.repliedAt ? (
              `${when(m.repliedAt)}${m.repliedBy ? ` by ${m.repliedBy}` : ""}`
            ) : (
              <span className="text-muted-foreground">Not yet</span>
            )}
          </dd>
        </div>
      </dl>

      <div className="flex flex-wrap items-center gap-3 border-t border-border pt-6">
        <a href={replyHref} className={buttonVariants({ size: "xs" })}>
          Reply by email
        </a>
        <MessageActions id={m.id} status={m.status} />
      </div>
      <p className="text-xs text-muted-foreground">
        Reply opens your mail app with the message quoted. Mark it replied once it&apos;s sent.
      </p>
    </div>
  );
}
