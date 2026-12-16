import Link from "next/link";
import { Eyebrow, eyebrowBaseClassName } from "./ui/eyebrow";
import { DoxaLogo } from "@/app/components/ui/doxa-logo";

const columns: Array<{ label: string; links: Array<{ label: string; href: string }> }> = [
  {
    label: "Shop",
    links: [
      { label: "All Watches", href: "/" },
      { label: "Collections", href: "/collections" },
      { label: "Your bag", href: "/checkout" },
      { label: "Track an order", href: "/track-order" },
    ],
  },
  {
    label: "Company",
    links: [
      { label: "Our Story", href: "/about" },
      { label: "Journal", href: "/stories" },
      { label: "Retailers", href: "/retailers" },
    ],
  },
  {
    label: "Help",
    links: [
      { label: "Service", href: "/help/service" },
      { label: "Delivery", href: "/help/shipping" },
      { label: "Returns", href: "/help/returns" },
      { label: "FAQ", href: "/help/faq" },
      { label: "Contact", href: "/contact" },
    ],
  },
  {
    label: "Connect",
    links: [
      { label: "Newsletter", href: "/newsletter" },
      { label: "Contact", href: "/contact" },
    ],
  },
];

export function SiteFooter() {
  const year = 2026;

  return (
    <footer className="border-t border-border bg-muted/40 px-6 py-16 md:px-12 lg:px-20">
      <div className="mx-auto max-w-[1440px]">
        <div className="mb-16 grid grid-cols-2 gap-12 md:grid-cols-5">
          {columns.map((col) => (
            <div key={col.label}>
              <h4 className="mb-6 text-[11px] font-bold uppercase tracking-[0.12em]">
                {col.label}
              </h4>
              <ul className="space-y-4">
                {col.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className={
                        eyebrowBaseClassName +
                        " text-muted-foreground transition-colors hover:text-foreground"
                      }
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <div className="col-span-2 flex items-start md:col-span-1 md:justify-end">
            <DoxaLogo size="lg" />
          </div>
        </div>

        <Eyebrow
          as="div"
          className="flex flex-col items-center justify-between gap-4 border-t border-border pt-8 md:flex-row"
        >
          <span>© {year} Doxa Editorial. All rights reserved.</span>
          <div className="flex gap-8">
            <Link href="/legal/privacy" className="transition-colors hover:text-foreground">
              Privacy Policy
            </Link>
            <Link href="/legal/terms" className="transition-colors hover:text-foreground">
              Terms of Service
            </Link>
            <Link href="/help/returns" className="transition-colors hover:text-foreground">
              Returns
            </Link>
          </div>
        </Eyebrow>
      </div>
    </footer>
  );
}
