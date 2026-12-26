import type { CurrentAdmin } from "@/lib/api";
import { ExternalLink } from "lucide-react";
import { AdminNav } from "./admin-nav";
import { AdminMobileNav } from "./admin-mobile-nav";
import { LogoutButton } from "./logout-button";
import { DoxaLogo } from "@/app/components/ui/doxa-logo";

/**
 * The header and side nav stay where they are; only the page content
 * scrolls. The nav is sticky under the header at full viewport height and
 * tightens its rows on short screens so it fits without a scrollbar of its
 * own. Below md it moves into a drawer opened from the header.
 */
export function AdminShell({
  admin,
  unreadMessages = 0,
  pendingOrders = 0,
  children,
}: {
  admin: CurrentAdmin;
  unreadMessages?: number;
  pendingOrders?: number;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-dvh flex-1 flex-col">
      <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-border bg-background px-4 md:px-6">
        <span className="flex items-center gap-3">
          <AdminMobileNav role={admin.role} unreadMessages={unreadMessages} pendingOrders={pendingOrders} />
          <DoxaLogo size="sm" />
          <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">Admin</span>
        </span>
        <div className="flex min-w-0 items-center gap-4">
          <span className="hidden min-w-0 truncate text-xs text-muted-foreground sm:block">
            {admin.name ?? admin.email}
            <span className="ml-2 text-muted-foreground/70">
              {admin.role === "SUPER_ADMIN" ? "Super Admin" : "Editor"}
            </span>
          </span>
          <a
            href="/"
            target="_blank"
            rel="noreferrer"
            className="flex min-h-11 items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            <ExternalLink className="size-4" aria-hidden />
            <span className="sr-only sm:not-sr-only">View store</span>
          </a>
          <LogoutButton />
        </div>
      </header>

      <div className="flex flex-1">
        <aside className="sticky top-16 hidden h-[calc(100dvh-4rem)] w-56 shrink-0 self-start overflow-y-auto border-r border-border py-4 [scrollbar-width:thin] md:block">
          <AdminNav role={admin.role} unreadMessages={unreadMessages} pendingOrders={pendingOrders} />
        </aside>
        <main className="min-w-0 flex-1 p-4 sm:p-6 md:p-8">
          <div className="mx-auto max-w-6xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
