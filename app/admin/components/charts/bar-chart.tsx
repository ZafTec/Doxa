"use client";

import { useState } from "react";
import { formatPrice } from "@/lib/util/money";
import { niceMax } from "@/lib/util/chart";

export type BarPoint = { label: string; longLabel: string; value: number };
type Format = "money" | "count";

const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });

function formatValue(value: number, format: Format, short = false): string {
  if (format === "count") return short ? compact.format(value) : value.toLocaleString("en-US");
  return short ? compact.format(value / 100) : formatPrice(value);
}

/**
 * One-series column chart: thin columns on a recessive grid, a hover/tap
 * tooltip, and a table view for screen readers and exact numbers. One series
 * only; two measures get two charts, never a second axis.
 */
export function BarChart({
  points,
  format,
  title,
  emptyText,
  height = 200,
}: {
  points: BarPoint[];
  format: Format;
  title: string;
  emptyText: string;
  height?: number;
}) {
  const [active, setActive] = useState<number | null>(null);
  const max = niceMax(Math.max(0, ...points.map((p) => p.value)));
  const empty = points.every((p) => p.value === 0);
  const step = Math.max(1, Math.ceil(points.length / 7));
  const total = points.reduce((s, p) => s + p.value, 0);
  const ticks = [max, max / 2, 0];

  const tip = active === null ? null : points[active];
  const tipLeft = active === null ? 0 : ((active + 0.5) / points.length) * 100;
  const tipShift = tipLeft < 15 ? "translate-x-0" : tipLeft > 85 ? "-translate-x-full" : "-translate-x-1/2";

  return (
    <figure className="space-y-3">
      <div className="flex gap-3">
        {/* Y axis */}
        <div className="relative w-10 shrink-0 text-right text-[11px] text-muted-foreground tabular-nums" style={{ height }} aria-hidden>
          {ticks.map((t, i) => (
            <span key={t} className="absolute right-0 -translate-y-1/2" style={{ top: `${(i / 2) * 100}%` }}>
              {formatValue(t, format, true)}
            </span>
          ))}
        </div>

        <div
          role="img"
          aria-label={`${title}. Total ${formatValue(total, format)} across ${points.length} periods.`}
          className="relative min-w-0 flex-1"
          style={{ height }}
          onMouseLeave={() => setActive(null)}
        >
          {/* Grid */}
          {ticks.map((t, i) => (
            <div
              key={t}
              aria-hidden
              className={"absolute inset-x-0 border-t " + (i === 2 ? "border-muted-foreground/50" : "border-border")}
              style={{ top: `${(i / 2) * 100}%` }}
            />
          ))}

          {/* Columns: the hit target is the full column, wider than the mark. */}
          <div className="absolute inset-0 flex items-end gap-[2px]">
            {points.map((p, i) => (
              <div
                key={i}
                className="flex h-full flex-1 cursor-default items-end justify-center"
                onMouseEnter={() => setActive(i)}
                onClick={() => setActive(active === i ? null : i)}
              >
                <div
                  className={
                    "w-full max-w-10 rounded-t-[4px] bg-foreground transition-opacity " +
                    (active === null || active === i ? "opacity-90" : "opacity-30")
                  }
                  style={{ height: p.value > 0 ? `max(2px, ${(p.value / max) * 100}%)` : 0 }}
                />
              </div>
            ))}
          </div>

          {empty && (
            <p className="absolute inset-0 flex items-center justify-center text-sm text-muted-foreground">{emptyText}</p>
          )}

          {tip && (
            <div
              aria-hidden
              className={"pointer-events-none absolute -top-2 z-10 -translate-y-full border border-border bg-background px-3 py-2 text-xs shadow-sm " + tipShift}
              style={{ left: `${tipLeft}%` }}
            >
              <span className="block text-muted-foreground">{tip.longLabel}</span>
              <span className="block font-medium tabular-nums">{formatValue(tip.value, format)}</span>
            </div>
          )}
        </div>
      </div>

      {/* X axis */}
      <div className="flex gap-3" aria-hidden>
        <div className="w-10 shrink-0" />
        <div className="flex flex-1 gap-[2px] text-[11px] text-muted-foreground">
          {points.map((p, i) => (
            <span key={i} className="flex-1 overflow-visible whitespace-nowrap text-center">
              {i % step === 0 ? p.label : ""}
            </span>
          ))}
        </div>
      </div>

      <details className="text-xs text-muted-foreground">
        <summary className="cursor-pointer select-none hover:text-foreground">View as table</summary>
        <table className="mt-2 w-full max-w-sm text-left tabular-nums">
          <caption className="sr-only">{title}</caption>
          <tbody>
            {points.map((p, i) => (
              <tr key={i} className="border-b border-border">
                <th scope="row" className="py-1 pr-4 font-normal">
                  {p.longLabel}
                </th>
                <td className="py-1 text-right text-foreground">{formatValue(p.value, format)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
