import { PlaceholderPage } from "@/app/components/ui/placeholder-page";
import { DoxaLogo } from "@/app/components/ui/doxa-logo";

/** Unmatched routes under /admin/* - not wrapped in AdminShell, since that requires an authenticated admin. */
export default function AdminNotFound() {
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <header className="flex h-16 items-center border-b border-border px-6">
        <span className="flex items-center gap-3">
          <DoxaLogo size="sm" />
          <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">Admin</span>
        </span>
      </header>
      <PlaceholderPage
        eyebrow="404"
        title="No such admin page."
        body="That route doesn't exist. Check the URL, or head back to the dashboard."
        mood="lost"
        cta={{ label: "Back to dashboard", href: "/admin" }}
      />
    </div>
  );
}
