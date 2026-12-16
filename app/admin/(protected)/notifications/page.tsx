import type { Metadata } from "next";
import Link from "next/link";
import { storeAdminApi } from "@/lib/api/endpoints/store-admin";
import { notificationDeliveryLive } from "@/lib/server/notify";
import { badgeVariants } from "@/app/components/ui/badge";
import { AdminEmptyState } from "@/app/admin/components/empty-state";
import { NotificationList } from "@/app/admin/components/notification-list";
import { actionLinkClassName } from "@/app/components/ui/text-link";

export const metadata: Metadata = { title: "Notifications" };

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

const CHANNELS = ["SMS", "EMAIL"] as const;

export default async function AdminNotificationsPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const channelParam = one(sp.channel);
  const channel = CHANNELS.find((c) => c === channelParam);
  const page = Math.max(1, Number(one(sp.page)) || 1);
  const result = await storeAdminApi.notifications({ channel, page });
  const live = notificationDeliveryLive();
  const pages = Math.max(1, Math.ceil(result.totalCount / result.pageSize));

  const href = (next: { channel?: string; page?: number }) => {
    const params = new URLSearchParams();
    const c = "channel" in next ? next.channel : channel;
    if (c) params.set("channel", c);
    if (next.page && next.page > 1) params.set("page", String(next.page));
    const qs = params.toString();
    return `/admin/notifications${qs ? `?${qs}` : ""}`;
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Notifications</h1>
        <p className="mt-1 max-w-[70ch] text-sm text-muted-foreground">
          Every order update for customers: placed, confirmed, out for delivery, delivered and cancelled. SMS is{" "}
          {live.sms ? "sent" : "logged only"} and email is {live.email ? "sent" : "logged only"}. Connecting providers
          is described in docs/notifications.md.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <Link href={href({ channel: undefined })} className={badgeVariants({ variant: channel ? "outline" : "solid" })}>
          All
        </Link>
        {CHANNELS.map((c) => (
          <Link key={c} href={href({ channel: c })} className={badgeVariants({ variant: channel === c ? "solid" : "outline" })}>
            {c === "SMS" ? "SMS" : "Email"}
          </Link>
        ))}
      </div>

      {result.data.length === 0 ? (
        <AdminEmptyState
          title="Nothing yet."
          body="When an order is placed or its status changes, the message for the customer shows up here."
        />
      ) : (
        <NotificationList items={result.data} showOrder />
      )}

      {pages > 1 && (
        <div className="flex items-center justify-between text-sm">
          {page > 1 ? <Link href={href({ page: page - 1 })} className={actionLinkClassName}>← Newer</Link> : <span />}
          <span className="text-muted-foreground tabular-nums">
            Page {page} of {pages}
          </span>
          {page < pages ? <Link href={href({ page: page + 1 })} className={actionLinkClassName}>Older →</Link> : <span />}
        </div>
      )}
    </div>
  );
}
