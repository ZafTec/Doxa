import { Search } from "lucide-react";
import { Input } from "@/app/components/ui/input";
import { buttonVariants } from "@/app/components/ui/button";

/** A list's search box. `keep` carries the active filter through the search. */
export function SearchForm({
  action,
  q,
  label,
  keep = {},
}: {
  action: string;
  q?: string;
  label: string;
  keep?: Record<string, string | undefined>;
}) {
  return (
    <form action={action} role="search" className="flex w-full sm:w-auto">
      {Object.entries(keep).map(([name, value]) => (value ? <input key={name} type="hidden" name={name} value={value} /> : null))}
      <Input name="q" type="search" defaultValue={q} placeholder={label} aria-label={label} className="h-11 sm:w-72" />
      <button type="submit" aria-label="Search" className={buttonVariants({ variant: "secondary", size: "md", className: "!h-11 !px-3 border-l-0" })}>
        <Search className="size-4" />
      </button>
    </form>
  );
}
