"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { AdminRole } from "@/lib/api";
import { LinkPending } from "@/app/components/ui/link-pending";

const links: Array<{ label: string; href: string; requires?: AdminRole }> = [
  { label: "Dashboard", href: "/admin" },
  { label: "Orders", href: "/admin/orders" },
  { label: "Notifications", href: "/admin/notifications" },
  { label: "Items", href: "/admin/items" },
  { label: "Inventory", href: "/admin/inventory" },
  { label: "Categories", href: "/admin/categories" },
  { label: "Messages", href: "/admin/messages" },
  { label: "Subscribers", href: "/admin/subscribers" },
  { label: "Store settings", href: "/admin/settings", requires: "SUPER_ADMIN" },
  { label: "Policies", href: "/admin/policies", requires: "SUPER_ADMIN" },
  { label: "Admin Users", href: "/admin/users", requires: "SUPER_ADMIN" },
  { label: "Your account", href: "/admin/account" },
];

export function AdminNav({ role, unreadMessages = 0 }: { role: AdminRole; unreadMessages?: number }) {
  const pathname = usePathname();

  return (
    <nav aria-label="Admin" className="space-y-1 [@media(max-height:620px)]:space-y-0">
      {links
        .filter((link) => !link.requires || link.requires === role)
        .map((link) => {
          const active =
            link.href === "/admin" ? pathname === "/admin" : pathname.startsWith(link.href);
          return (
            <Link
              key={link.href}
              href={link.href}
              aria-current={active ? "page" : undefined}
              className={
                "relative block border-l-2 px-4 py-2 text-sm transition-colors [@media(max-height:620px)]:py-1.5 " +
                (active
                  ? "border-accent font-medium text-foreground"
                  : "border-transparent text-muted-foreground hover:border-border hover:bg-muted/60 hover:text-foreground")
              }
            >
              {link.label}
              {link.href === "/admin/messages" && unreadMessages > 0 && (
                <span className="ml-2 inline-flex min-w-5 items-center justify-center bg-foreground px-1.5 text-[11px] font-medium tabular-nums text-background">
                  {unreadMessages}
                  <span className="sr-only"> new</span>
                </span>
              )}
              <LinkPending />
            </Link>
          );
        })}
    </nav>
  );
}
