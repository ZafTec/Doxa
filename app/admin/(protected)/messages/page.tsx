import { storeAdminApi } from "@/lib/api/endpoints/store-admin";
import { Eyebrow } from "@/app/components/ui/eyebrow";
import { AdminEmptyState } from "@/app/admin/components/empty-state";
import { HandledToggle } from "./handled-toggle";

const when = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Addis_Ababa" });

export default async function AdminMessagesPage() {
  const inbox = await storeAdminApi.inbox();

  return (
    <div className="space-y-12">
      <div>
        <h1 className="mb-1 text-2xl font-semibold tracking-tight">Messages</h1>
        <p className="text-sm text-muted-foreground">From the storefront&apos;s contact form.</p>
      </div>

      {inbox.messages.length === 0 ? (
        <AdminEmptyState title="No messages yet." body="Messages sent from the Contact page show up here." />
      ) : (
        <ul className="divide-y divide-border border-y border-border">
          {inbox.messages.map((m) => (
            <li key={m.id} className={"space-y-2 py-5 " + (m.handled ? "opacity-60" : "")}>
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <span className="text-sm font-medium">{m.subject}</span>
                <span className="text-xs text-muted-foreground tabular-nums">{when(m.createdAt)}</span>
              </div>
              <p className="text-xs text-muted-foreground">
                {m.name} ·{" "}
                <a href={`mailto:${m.email}`} className="underline underline-offset-4">
                  {m.email}
                </a>
              </p>
              <p className="whitespace-pre-line text-sm">{m.message}</p>
              <HandledToggle id={m.id} handled={m.handled} />
            </li>
          ))}
        </ul>
      )}

      <section className="space-y-3">
        <Eyebrow as="h2">Newsletter sign-ups ({inbox.subscriberCount})</Eyebrow>
        {inbox.subscribers.length === 0 ? (
          <p className="text-sm text-muted-foreground">No sign-ups yet.</p>
        ) : (
          <ul className="space-y-1 text-sm">
            {inbox.subscribers.map((s) => (
              <li key={s.email} className="flex justify-between gap-4">
                <span>{s.email}</span>
                <span className="text-xs text-muted-foreground tabular-nums">{when(s.createdAt)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
