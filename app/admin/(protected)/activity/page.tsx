import Link from "next/link";
import { storeAdminApi } from "@/lib/api/endpoints/store-admin";
import { AdminEmptyState } from "@/app/admin/components/empty-state";
import { PageHeader } from "@/app/admin/components/page-header";
import { SearchForm } from "@/app/admin/components/search-form";
import { actionLinkClassName } from "@/app/components/ui/text-link";

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

const when = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Addis_Ababa" });

export default async function ActivityPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const q = one(sp.q)?.trim().slice(0, 100) || undefined;
  const page = Math.max(1, Math.floor(Number(one(sp.page))) || 1);
  const log = await storeAdminApi.activity({ q, page });
  const totalPages = Math.max(1, Math.ceil(log.totalCount / log.pageSize));
  const href = (n: number) => `/admin/activity?${new URLSearchParams({ ...(q ? { q } : {}), page: String(n) })}`;

  return (
    <div>
      <PageHeader
        title="Activity log"
        help="Sign-ins and every change made in the admin, newest first. Addis Ababa time."
        action={<SearchForm action="/admin/activity" q={q} label="Search by person or action" />}
      />
      {log.data.length === 0 ? (
        <AdminEmptyState title={q ? "Nothing matches." : "Nothing recorded yet."} body={q ? "Try another search." : "Changes show up here as they happen."} />
      ) : (
        <ul className="border-t border-border">
          {log.data.map((e) => (
            <li key={e.id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-border px-2 py-3">
              <span className="min-w-0 break-words text-sm">
                <span className="font-medium">{e.actorName}</span>
                <span className="block text-muted-foreground">{e.summary}</span>
              </span>
              <time dateTime={e.createdAt} className="text-xs tabular-nums text-muted-foreground">
                {when.format(new Date(e.createdAt))}
              </time>
            </li>
          ))}
        </ul>
      )}
      {totalPages > 1 && (
        <div className="mt-6 flex justify-between text-sm">
          {page > 1 ? <Link href={href(page - 1)} className={actionLinkClassName}>Newer</Link> : <span />}
          <span className="tabular-nums text-muted-foreground">Page {page} of {totalPages}</span>
          {page < totalPages ? <Link href={href(page + 1)} className={actionLinkClassName}>Older</Link> : <span />}
        </div>
      )}
    </div>
  );
}
