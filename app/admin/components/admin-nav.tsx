"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  Boxes,
  FileText,
  History,
  House,
  Mail,
  MessageSquare,
  Package,
  Settings,
  ShoppingBag,
  Tags,
  UserRound,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { AdminRole } from "@/lib/api";
import { LinkPending } from "@/app/components/ui/link-pending";

type NavLink = { label: string; href: string; icon: LucideIcon; requires?: AdminRole };

// Grouped by the job being done: daily work first, set-up last.
const groups: Array<{ title?: string; links: NavLink[] }> = [
  {
    links: [
      { label: "Home", href: "/admin", icon: House },
      { label: "Orders", href: "/admin/orders", icon: ShoppingBag },
      { label: "Messages", href: "/admin/messages", icon: MessageSquare },
    ],
  },
  {
    title: "Catalog",
    links: [
      { label: "Products", href: "/admin/items", icon: Package },
      { label: "Stock", href: "/admin/inventory", icon: Boxes },
      { label: "Categories", href: "/admin/categories", icon: Tags },
    ],
  },
  {
    title: "Customers",
    links: [
      { label: "Subscribers", href: "/admin/subscribers", icon: Mail },
      { label: "Sent notices", href: "/admin/notifications", icon: Bell },
    ],
  },
  {
    title: "Store",
    links: [
      { label: "Settings", href: "/admin/settings", icon: Settings, requires: "SUPER_ADMIN" },
      { label: "Policies", href: "/admin/policies", icon: FileText, requires: "SUPER_ADMIN" },
      { label: "Team", href: "/admin/users", icon: Users },
      { label: "Activity log", href: "/admin/activity", icon: History },
      { label: "My account", href: "/admin/account", icon: UserRound },
    ],
  },
];

export type NavCounts = { unreadMessages?: number; pendingOrders?: number };

export function AdminNav({ role, unreadMessages = 0, pendingOrders = 0 }: { role: AdminRole } & NavCounts) {
  const pathname = usePathname();
  const counts: Record<string, [number, string]> = {
    "/admin/messages": [unreadMessages, "unread"],
    "/admin/orders": [pendingOrders, "to confirm"],
  };

  return (
    <nav aria-label="Admin" className="space-y-4">
      {groups.map((group, i) => (
        <div key={group.title ?? i}>
          {group.title && <p className="px-5 pb-1 text-xs font-medium text-muted-foreground">{group.title}</p>}
          {group.links
            .filter((link) => !link.requires || link.requires === role)
            .map(({ href, label, icon: Icon }) => {
              const active = href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
              const [count, what] = counts[href] ?? [0, ""];
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={
                    "relative mx-2 flex min-h-11 items-center gap-3 px-3 text-sm transition-colors md:min-h-10 " +
                    (active ? "bg-muted font-medium text-foreground" : "text-muted-foreground hover:bg-muted/60 hover:text-foreground")
                  }
                >
                  <Icon className="size-4 shrink-0" aria-hidden />
                  <span className="flex-1">{label}</span>
                  {count > 0 && (
                    <span className="inline-flex min-w-5 items-center justify-center bg-foreground px-1.5 text-[11px] font-medium tabular-nums text-background">
                      {count}
                      <span className="sr-only"> {what}</span>
                    </span>
                  )}
                  <LinkPending />
                </Link>
              );
            })}
        </div>
      ))}
    </nav>
  );
}
