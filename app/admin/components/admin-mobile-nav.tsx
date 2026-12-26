"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import type { AdminRole } from "@/lib/api";
import { IconButton } from "@/app/components/ui/icon-button";
import { DoxaLogo } from "@/app/components/ui/doxa-logo";
import { useScrollLock } from "@/lib/util/use-scroll-lock";
import { AdminNav } from "./admin-nav";

/** The admin nav as a left drawer on small screens. Closes on navigation. */
export function AdminMobileNav({ role, unreadMessages, pendingOrders }: { role: AdminRole; unreadMessages: number; pendingOrders: number }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }
  useScrollLock(open);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className="md:hidden">
      <IconButton aria-label="Open admin menu" aria-expanded={open} onClick={() => setOpen(true)} className="-ml-2">
        <Menu className="size-5" />
      </IconButton>
      {open && (
        <>
          <div aria-hidden onClick={() => setOpen(false)} className="fixed inset-0 z-40 bg-black/40" />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Admin menu"
            className="fixed inset-y-0 left-0 z-50 flex h-dvh w-64 flex-col overscroll-contain border-r border-border bg-background py-4"
          >
            <div className="mb-4 flex items-center justify-between px-4">
              <DoxaLogo size="sm" />
              <IconButton size="sm" aria-label="Close admin menu" onClick={() => setOpen(false)} autoFocus>
                <X className="size-5" />
              </IconButton>
            </div>
            <div className="flex-1 overflow-y-auto">
              <AdminNav role={role} unreadMessages={unreadMessages} pendingOrders={pendingOrders} />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
