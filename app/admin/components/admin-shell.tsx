import type { CurrentAdmin } from "@/lib/api";
import { AdminNav } from "./admin-nav";
import { LogoutButton } from "./logout-button";
import { DoxaLogo } from "@/app/components/ui/doxa-logo";

export function AdminShell({
  admin,
  unreadMessages = 0,
  children,
}: {
  admin: CurrentAdmin;
  unreadMessages?: number;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <header className="flex h-16 items-center justify-between border-b border-border px-6">
        <span className="flex items-center gap-3">
          <DoxaLogo size="sm" />
          <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">Admin</span>
        </span>
        <div className="flex items-center gap-4">
          <span className="text-xs text-muted-foreground">
            {admin.name ?? admin.email}
            <span className="ml-2 text-muted-foreground/70">
              {admin.role === "SUPER_ADMIN" ? "Super Admin" : "Editor"}
            </span>
          </span>
          <LogoutButton />
        </div>
      </header>

      <div className="flex flex-1">
        <aside className="w-56 shrink-0 border-r border-border py-6">
          <AdminNav role={admin.role} unreadMessages={unreadMessages} />
        </aside>
        <main className="flex-1 p-8">{children}</main>
      </div>
    </div>
  );
}
