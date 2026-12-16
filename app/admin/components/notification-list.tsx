import Link from "next/link";
import type { NotificationLogDto } from "@/lib/server/order/dto";
import { NOTIFICATION_TEMPLATE_LABELS, type NotificationTemplate } from "@/lib/server/notify/templates";
import { formatEthiopianPhone } from "@/lib/content/commerce";
import { formatOrderTime } from "@/lib/util/order-number";
import { badgeVariants } from "@/app/components/ui/badge";

const STATUS_LABEL: Record<NotificationLogDto["status"], string> = {
  LOGGED: "Logged, not sent",
  SENT: "Sent",
  FAILED: "Failed",
};

/** Order notifications with their full text, newest first. */
export function NotificationList({ items, showOrder = false }: { items: NotificationLogDto[]; showOrder?: boolean }) {
  return (
    <ul className="divide-y divide-border border-y border-border">
      {items.map((n) => (
        <li key={n.id} className="py-3 text-sm">
          <details>
            <summary className="flex cursor-pointer flex-wrap items-center gap-x-3 gap-y-1">
              <span className={badgeVariants({ variant: n.status === "SENT" ? "solid" : "outline" })}>{n.channel}</span>
              {showOrder && n.orderNumber && n.orderId && (
                <Link href={`/admin/orders/${n.orderId}`} className="font-mono tracking-[0.04em] underline-offset-4 hover:underline">
                  {n.orderNumber}
                </Link>
              )}
              <span className="font-medium">
                {NOTIFICATION_TEMPLATE_LABELS[n.template as NotificationTemplate] ?? n.template}
              </span>
              <span className="text-muted-foreground">
                to {n.channel === "SMS" ? formatEthiopianPhone(n.recipient) : n.recipient}
              </span>
              <span className={n.status === "FAILED" ? "font-medium" : "text-muted-foreground"}>
                {STATUS_LABEL[n.status]}
              </span>
              <span className="ml-auto text-xs text-muted-foreground tabular-nums">{formatOrderTime(n.createdAt)}</span>
            </summary>
            <div className="mt-3 space-y-2 bg-muted p-4">
              {n.subject && <p className="font-medium">{n.subject}</p>}
              <p className="whitespace-pre-line text-muted-foreground">{n.body}</p>
              <p className="text-xs text-muted-foreground">
                Provider: {n.provider}
                {n.error ? ` · ${n.error}` : ""}
              </p>
            </div>
          </details>
        </li>
      ))}
    </ul>
  );
}
