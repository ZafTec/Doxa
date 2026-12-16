import Link from "next/link";
import { storeAdminApi } from "@/lib/api/endpoints/store-admin";
import { MESSAGE_STATUSES, MESSAGE_STATUS_LABELS, type MessageStatus } from "@/lib/content/messages";
import { badgeVariants } from "@/app/components/ui/badge";
import { eyebrowBaseClassName } from "@/app/components/ui/eyebrow";
import { Input } from "@/app/components/ui/input";
import { AdminEmptyState } from "@/app/admin/components/empty-state";

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

const when = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Addis_Ababa" });

export default async function AdminMessagesPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const statusParam = one(sp.status);
  const status = MESSAGE_STATUSES.includes(statusParam as MessageStatus) ? (statusParam as MessageStatus) : undefined;
  const q = one(sp.q)?.trim() || undefined;
  const { data, counts } = await storeAdminApi.messages({ status, q });

  const href = (s?: MessageStatus) => {
    const params = new URLSearchParams();
    if (s) params.set("status", s);
    if (q) params.set("q", q);
    const qs = params.toString();
    return qs ? `/admin/messages?${qs}` : "/admin/messages";
  };
  const openCount = counts.NEW + counts.READ + counts.REPLIED;

  return (
    <div>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="mb-1 text-2xl font-semibold tracking-tight">Messages</h1>
          <p className="text-sm text-muted-foreground">
            From the storefront&apos;s contact form.{" "}
            {counts.NEW > 0 ? `${counts.NEW} new.` : "Nothing new."}
          </p>
        </div>
        <form action="/admin/messages" className="flex items-center gap-2">
          {status && <input type="hidden" name="status" value={status} />}
          <Input compact name="q" defaultValue={q} placeholder="Name, email, subject, order" className="w-56" />
          <button type="submit" className={eyebrowBaseClassName + " text-muted-foreground hover:text-foreground"}>
            Search
          </button>
        </form>
      </div>

      <div className="mb-6 flex flex-wrap gap-2">
        <Link href={href()} className={badgeVariants({ variant: status ? "outline" : "solid" })}>
          Inbox ({openCount})
        </Link>
        {MESSAGE_STATUSES.map((s) => (
          <Link key={s} href={href(s)} className={badgeVariants({ variant: status === s ? "solid" : "outline" })}>
            {MESSAGE_STATUS_LABELS[s]} ({counts[s]})
          </Link>
        ))}
      </div>

      {data.length === 0 ? (
        <AdminEmptyState
          title={q || status ? "No messages match." : "No messages yet."}
          body={q || status ? "Try another filter or search." : "Messages sent from the Contact page show up here."}
        />
      ) : (
        <ul className="divide-y divide-border border-y border-border">
          {data.map((m) => (
            <li key={m.id}>
              <Link
                href={`/admin/messages/${m.id}`}
                className={"grid gap-1 py-4 transition-colors hover:bg-muted sm:grid-cols-[180px_1fr_auto] sm:gap-6 sm:px-2 " + (m.status === "ARCHIVED" ? "opacity-60" : "")}
              >
                <span className={"truncate text-sm " + (m.status === "NEW" ? "font-semibold" : "")}>
                  {m.status === "NEW" && <span aria-hidden className="mr-2 inline-block size-1.5 bg-foreground align-middle" />}
                  {m.name}
                </span>
                <span className="min-w-0 text-sm">
                  <span className={m.status === "NEW" ? "font-semibold" : "font-medium"}>{m.subject}</span>
                  {m.orderNumber && <span className="ml-2 text-xs text-muted-foreground">{m.orderNumber}</span>}
                  <span className="block truncate text-muted-foreground">{m.preview}</span>
                </span>
                <span className="text-xs text-muted-foreground tabular-nums sm:text-right">
                  {when(m.createdAt)}
                  <span className="block">{MESSAGE_STATUS_LABELS[m.status]}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
