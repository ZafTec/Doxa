import Link from "next/link";
import { authApi } from "@/lib/api/endpoints/auth";
import { storeAdminApi } from "@/lib/api/endpoints/store-admin";
import {
  NEWSLETTER_SOURCES,
  NEWSLETTER_SOURCE_LABELS,
  SUBSCRIBER_STATUSES,
  SUBSCRIBER_STATUS_LABELS,
  type NewsletterSource,
  type SubscriberStatus,
} from "@/lib/content/newsletter";
import { badgeVariants } from "@/app/components/ui/badge";
import { Eyebrow, eyebrowBaseClassName } from "@/app/components/ui/eyebrow";
import { Input, Select } from "@/app/components/ui/input";
import { buttonVariants } from "@/app/components/ui/button";
import { AdminEmptyState } from "@/app/admin/components/empty-state";
import { RemoveSubscriber } from "./remove-subscriber";
import { actionLinkClassName } from "@/app/components/ui/text-link";

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

const day = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { dateStyle: "medium", timeZone: "Africa/Addis_Ababa" });

export default async function AdminSubscribersPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const statusParam = one(sp.status);
  const sourceParam = one(sp.source);
  const status = SUBSCRIBER_STATUSES.includes(statusParam as SubscriberStatus) ? (statusParam as SubscriberStatus) : undefined;
  const source = NEWSLETTER_SOURCES.includes(sourceParam as NewsletterSource) ? (sourceParam as NewsletterSource) : undefined;
  const q = one(sp.q)?.trim() || undefined;
  const page = Math.max(1, Number(one(sp.page)) || 1);

  const [admin, result] = await Promise.all([authApi.me(), storeAdminApi.subscribers({ status, source, q, page })]);
  const superAdmin = admin.role === "SUPER_ADMIN";
  const totalPages = Math.max(1, Math.ceil(result.total / result.pageSize));

  const params = (next: { status?: string; page?: number }) => {
    const p = new URLSearchParams();
    const s = "status" in next ? next.status : status;
    if (s) p.set("status", s);
    if (source) p.set("source", source);
    if (q) p.set("q", q);
    if (next.page && next.page > 1) p.set("page", String(next.page));
    return p.toString();
  };
  const href = (next: { status?: string; page?: number }) => {
    const qs = params(next);
    return qs ? `/admin/subscribers?${qs}` : "/admin/subscribers";
  };
  const exportQs = params({});

  return (
    <div>
      <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="mb-1 text-2xl font-semibold tracking-tight">Subscribers</h1>
          <p className="text-sm text-muted-foreground">
            {result.counts.SUBSCRIBED} subscribed
            {result.counts.PENDING > 0 && ` · ${result.counts.PENDING} waiting to confirm`}
            {result.counts.UNSUBSCRIBED > 0 && ` · ${result.counts.UNSUBSCRIBED} unsubscribed`}
          </p>
        </div>
        {superAdmin && (
          <a href={`/api/admin/subscribers/export${exportQs ? `?${exportQs}` : ""}`} className={buttonVariants({ variant: "secondary", size: "xs" })}>
            Export CSV
          </a>
        )}
      </div>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          <Link href={href({ status: undefined })} className={badgeVariants({ variant: status ? "outline" : "solid" })}>
            All
          </Link>
          {SUBSCRIBER_STATUSES.map((s) => (
            <Link key={s} href={href({ status: s })} className={badgeVariants({ variant: status === s ? "solid" : "outline" })}>
              {SUBSCRIBER_STATUS_LABELS[s]} ({result.counts[s]})
            </Link>
          ))}
        </div>
        <form action="/admin/subscribers" className="flex items-center gap-2">
          {status && <input type="hidden" name="status" value={status} />}
          <Select compact name="source" defaultValue={source ?? ""} aria-label="Source">
            <option value="">Any source</option>
            {NEWSLETTER_SOURCES.map((s) => (
              <option key={s} value={s}>
                {NEWSLETTER_SOURCE_LABELS[s]}
              </option>
            ))}
          </Select>
          <Input compact name="q" defaultValue={q} placeholder="Email" className="w-44" />
          <button type="submit" className={eyebrowBaseClassName + " text-muted-foreground hover:text-foreground"}>
            Filter
          </button>
        </form>
      </div>

      {result.data.length === 0 ? (
        <AdminEmptyState
          title={q || status || source ? "No subscribers match." : "No subscribers yet."}
          body={
            q || status || source
              ? "Try another filter."
              : "Sign-ups from the footer, newsletter page, contact page and checkout show up here."
          }
        />
      ) : (
        <table className="w-full border-collapse text-sm">
          <thead>
            <Eyebrow as="tr" className="border-b border-border text-left">
              <th className="py-3 pr-4">Email</th>
              <th className="py-3 pr-4">Status</th>
              <th className="hidden py-3 pr-4 md:table-cell">Source</th>
              <th className="py-3 pr-4">Opted in</th>
              {superAdmin && <th className="py-3 text-right"><span className="sr-only">Actions</span></th>}
            </Eyebrow>
          </thead>
          <tbody>
            {result.data.map((s) => (
              <tr key={s.id} className="border-b border-border align-top">
                <td className="py-3 pr-4 font-medium break-all">{s.email}</td>
                <td className="py-3 pr-4">
                  {SUBSCRIBER_STATUS_LABELS[s.status]}
                  {s.unsubscribedAt && <span className="block text-xs text-muted-foreground">{day(s.unsubscribedAt)}</span>}
                </td>
                <td className="hidden py-3 pr-4 text-muted-foreground md:table-cell">{NEWSLETTER_SOURCE_LABELS[s.source]}</td>
                <td className="py-3 pr-4 tabular-nums">
                  <span title={s.consentText}>{day(s.consentAt)}</span>
                  {s.confirmedAt && s.confirmedAt !== s.consentAt && (
                    <span className="block text-xs text-muted-foreground">Confirmed {day(s.confirmedAt)}</span>
                  )}
                </td>
                {superAdmin && (
                  <td className="py-3 text-right">
                    <RemoveSubscriber id={s.id} email={s.email} />
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {totalPages > 1 && (
        <div className="mt-6 flex items-center justify-between text-sm">
          {page > 1 ? (
            <Link href={href({ page: page - 1 })} className={actionLinkClassName}>
              ← Newer
            </Link>
          ) : (
            <span />
          )}
          <span className="text-muted-foreground tabular-nums">
            Page {page} of {totalPages}
          </span>
          {page < totalPages ? (
            <Link href={href({ page: page + 1 })} className={actionLinkClassName}>
              Older →
            </Link>
          ) : (
            <span />
          )}
        </div>
      )}

      <p className="mt-8 max-w-[640px] text-xs text-muted-foreground">
        Hover an opt-in date to see the exact wording the person agreed to. Only email people marked Subscribed, and
        keep the unsubscribe link in every email. Remove deletes the record entirely, for someone who asks to be
        forgotten.
      </p>
    </div>
  );
}
