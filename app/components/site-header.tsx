"use client";

import Link from "next/link";
import { Menu } from "lucide-react";
import { useUiStore } from "@/lib/store";
import { ThemeToggle } from "./theme-toggle";
import { CartButton } from "./cart-button";
import { IconButton } from "./ui/icon-button";
import { LinkPending } from "./ui/link-pending";
import { DoxaLogo } from "@/app/components/ui/doxa-logo";

const navLinks = [
  { label: "Watches", href: "/" },
  { label: "Collections", href: "/collections" },
  { label: "Stories", href: "/stories" },
];

export function SiteHeader() {
  const toggleSidebar = useUiStore((s) => s.toggleSidebar);

  return (
    <header
      className="sticky top-0 z-30 h-16 border-b border-border bg-background/80 backdrop-blur"
      // Anchored during page transitions: content moves, the header doesn't.
      style={{ viewTransitionName: "site-header" }}
    >
      <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between px-6 md:px-12 lg:px-20">
        <div className="flex items-center gap-6">
          <IconButton onClick={toggleSidebar} aria-label="Open menu">
            <Menu className="size-5" />
          </IconButton>
          <Link href="/" aria-label="Doxa home" className="text-foreground transition-opacity hover:opacity-70">
            <DoxaLogo size="sm" />
          </Link>
        </div>

        <nav className="hidden items-center gap-8 md:flex">
          {navLinks.map((link) => (
            <Link
              key={link.label}
              href={link.href}
              className="relative border-b border-transparent py-5 text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground transition-colors hover:text-foreground"
            >
              {link.label}
              <LinkPending />
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <CartButton />
        </div>
      </div>
    </header>
  );
}
