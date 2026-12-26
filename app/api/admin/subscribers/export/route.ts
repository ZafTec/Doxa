import { requireSuperAdmin } from "@/lib/server/auth/session";
import { db } from "@/lib/server/db";
import { handler, parseQuery } from "@/lib/server/http";
import { listSubscribersQuerySchema } from "@/lib/server/newsletter/schema";
import { exportSubscribers } from "@/lib/server/newsletter/service";
import { NEWSLETTER_SOURCE_LABELS, SUBSCRIBER_STATUS_LABELS } from "@/lib/content/newsletter";
import { toCsv } from "@/lib/util/csv";
import { recordAudit } from "@/lib/server/audit/service";

/** CSV of subscribers matching the list filters. Super admins only (it's personal data). */
export const GET = handler(async (request: Request) => {
  const admin = await requireSuperAdmin();
  const query = parseQuery(request, listSubscribersQuerySchema);
  const rows = await exportSubscribers(db(), query);
  const csv = toCsv(
    ["email", "status", "source", "consent_at", "confirmed_at", "unsubscribed_at", "consent_text"],
    rows.map((r) => [
      r.email,
      SUBSCRIBER_STATUS_LABELS[r.status],
      NEWSLETTER_SOURCE_LABELS[r.source],
      r.consentAt,
      r.confirmedAt,
      r.unsubscribedAt,
      r.consentText,
    ]),
  );
  await recordAudit(db(), admin, "subscriber.export", `Downloaded ${rows.length} subscribers`);
  const date = new Date().toISOString().slice(0, 10);
  const suffix = query.status ? `-${query.status.toLowerCase()}` : "";
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="doxa-subscribers${suffix}-${date}.csv"`,
      "Cache-Control": "no-store",
    },
  });
});
