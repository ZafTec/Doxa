"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Check, ChevronDown, Search } from "lucide-react";
import { Button } from "../ui/button";
import { badgeVariants } from "../ui/badge";

export type FilterOption = {
  value: string;
  label: string;
};

export type FilterControlsProps = {
  brands: FilterOption[];
  categories: FilterOption[];
};

/**
 * Top-of-catalog filter row: two multi-select dropdowns (Brand, Category).
 * State is driven entirely through URL search params so RSCs re-render
 * with the right server data on every change. Page resets to 1 when a
 * filter changes.
 */
export function FilterControls({ brands, categories }: FilterControlsProps) {
  const router = useRouter();
  const sp = useSearchParams();

  const activeBrands = csvParam(sp.get("brand"));
  const activeCategories = csvParam(sp.get("category"));

  function commit(next: { brand?: string[]; category?: string[] }) {
    const params = new URLSearchParams(sp.toString());
    setMulti(params, "brand", next.brand ?? activeBrands);
    setMulti(params, "category", next.category ?? activeCategories);
    params.delete("page");
    const q = params.toString();
    router.push(q ? `/?${q}` : "/");
  }

  return (
    <section className="border-b border-border">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-6 py-3 md:px-12 lg:px-20">
        <div className="flex flex-wrap items-center gap-3">
          <MultiSelectMenu
            label="Brand"
            options={brands}
            selected={activeBrands}
            onChange={(brand) => commit({ brand })}
          />
          <MultiSelectMenu
            label="Category"
            options={categories}
            selected={activeCategories}
            onChange={(category) => commit({ category })}
          />
          {(activeBrands.length > 0 || activeCategories.length > 0) && (
            <Button variant="ghost" size="xs" onClick={() => commit({ brand: [], category: [] })}>
              Clear all
            </Button>
          )}
        </div>
        <form
          role="search"
          className="flex items-center border border-border has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-accent"
          onSubmit={(e) => {
            e.preventDefault();
            const value = String(new FormData(e.currentTarget).get("q") ?? "").trim();
            const params = new URLSearchParams(sp.toString());
            if (value) params.set("q", value);
            else params.delete("q");
            params.delete("page");
            const qs = params.toString();
            router.push(qs ? `/?${qs}` : "/");
          }}
        >
          <input
            key={sp.get("q") ?? ""}
            name="q"
            type="search"
            defaultValue={sp.get("q") ?? ""}
            placeholder="Search watches"
            aria-label="Search watches"
            className="h-11 w-44 bg-transparent px-3 text-sm outline-none sm:w-56"
          />
          <button type="submit" aria-label="Search" className="flex size-11 items-center justify-center border-l border-border hover:bg-muted">
            <Search className="size-4" />
          </button>
        </form>
      </div>
    </section>
  );
}

function MultiSelectMenu({
  label,
  options,
  selected,
  onChange,
}: {
  label: string;
  options: FilterOption[];
  selected: string[];
  onChange: (next: string[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onDown(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    function onEsc(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    window.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onEsc);
    return () => {
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onEsc);
    };
  }, [open]);

  function toggle(value: string) {
    if (selected.includes(value)) onChange(selected.filter((v) => v !== value));
    else onChange([...selected, value]);
  }

  const summary =
    selected.length === 0
      ? label
      : selected.length === 1
        ? `${label}: ${labelFor(options, selected[0])}`
        : `${label}: ${selected.length}`;

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className={badgeVariants({
          variant: selected.length > 0 ? "solid" : "outline",
          className: "min-h-11 gap-2 active:scale-[0.97] " + (selected.length === 0 ? "hover:bg-muted" : ""),
        })}
      >
        {summary}
        <ChevronDown className="size-3" />
      </button>

      {open && (
        <div className="absolute left-0 top-full z-30 mt-2 w-56 border border-border bg-background py-2">
          {options.length === 0 ? (
            <span className="block px-3 py-2 text-xs text-muted-foreground">
              No options yet.
            </span>
          ) : (
            options.map((opt) => {
              const checked = selected.includes(opt.value);
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => toggle(opt.value)}
                  className="flex w-full items-center justify-between px-3 py-2 text-sm transition-colors hover:bg-muted"
                >
                  <span>{opt.label}</span>
                  {checked && <Check className="size-4 text-accent" />}
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}

function labelFor(options: FilterOption[], value: string): string {
  return options.find((o) => o.value === value)?.label ?? value;
}

function csvParam(raw: string | null): string[] {
  if (!raw) return [];
  return raw.split(",").map((s) => s.trim()).filter(Boolean);
}

function setMulti(params: URLSearchParams, key: string, values: string[]): void {
  if (values.length === 0) params.delete(key);
  else params.set(key, values.join(","));
}
