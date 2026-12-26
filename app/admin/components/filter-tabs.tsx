import Link from "next/link";

/** The filters above a list, big enough to tap. */
export function FilterTabs({
  label,
  tabs,
}: {
  label: string;
  tabs: Array<{ label: string; href: string; active: boolean }>;
}) {
  return (
    <nav aria-label={label} className="mb-6 flex gap-2 overflow-x-auto pb-1">
      {tabs.map((t) => (
        <Link
          key={t.href}
          href={t.href}
          aria-current={t.active ? "page" : undefined}
          className={
            "flex h-11 shrink-0 items-center whitespace-nowrap border px-4 text-sm transition-colors " +
            (t.active
              ? "border-accent bg-accent text-accent-foreground"
              : "border-border text-muted-foreground hover:border-muted-foreground hover:text-foreground")
          }
        >
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
