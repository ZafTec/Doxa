import { Skeleton, SkeletonText, LoadingRegion } from "@/app/components/ui/skeleton";
import { cardClassName } from "@/app/components/ui/card";

/*
 * Loading states for admin screens, one per page shape. Each keeps the
 * footprint of the real page (title, toolbar, table, cards) so the content
 * lands where the grey was instead of pushing things around.
 */

function TitleRow({ toolbar = true, titleWidth = "w-40" }: { toolbar?: boolean; titleWidth?: string }) {
  return (
    <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
      <SkeletonText size="title" className={titleWidth} />
      {toolbar && <Skeleton className="h-8 w-56" />}
    </div>
  );
}

/** List pages: title, optional filter chips, a table of rows. */
export function AdminTableSkeleton({
  label,
  columns = 5,
  rows = 8,
  filters = 0,
  toolbar = true,
}: {
  label: string;
  columns?: number;
  rows?: number;
  filters?: number;
  toolbar?: boolean;
}) {
  const widths = ["w-24", "w-32", "w-40", "w-20", "w-28", "w-16"];
  return (
    <LoadingRegion label={`Loading ${label}`}>
      <TitleRow toolbar={toolbar} />
      {filters > 0 && (
        <div className="mb-6 flex flex-wrap gap-2">
          {Array.from({ length: filters }).map((_, i) => (
            <Skeleton key={i} className={"h-7 " + (i === 0 ? "w-12" : "w-20")} />
          ))}
        </div>
      )}
      <div className="border-b border-border py-3">
        <div className="flex gap-6">
          {Array.from({ length: columns }).map((_, i) => (
            <SkeletonText key={i} size="eyebrow" className={"flex-1 " + (i === columns - 1 ? "max-w-16" : "max-w-24")} />
          ))}
        </div>
      </div>
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="flex items-center gap-6 border-b border-border py-4">
          {Array.from({ length: columns }).map((_, c) => (
            <div key={c} className={"flex-1 space-y-2 " + (c === columns - 1 ? "flex flex-col items-end" : "")}>
              <SkeletonText className={widths[(r + c) % widths.length] + " max-w-full"} />
              {c === 2 && <SkeletonText size="eyebrow" className="w-24 max-w-full" />}
            </div>
          ))}
        </div>
      ))}
    </LoadingRegion>
  );
}

/** Detail pages: title and actions, a main column of panels, a side column. */
export function AdminDetailSkeleton({ label, side = true }: { label: string; side?: boolean }) {
  return (
    <LoadingRegion label={`Loading ${label}`} className="space-y-10">
      <div className="space-y-3">
        <SkeletonText size="eyebrow" className="w-24" />
        <SkeletonText size="title" className="w-64" />
        <div className="flex gap-2 pt-2">
          <Skeleton className="h-9 w-32" />
          <Skeleton className="h-9 w-28" />
        </div>
      </div>
      <div className={side ? "grid gap-8 lg:grid-cols-[1fr_320px]" : "max-w-[760px]"}>
        <div className="space-y-8">
          {[5, 3].map((lines, i) => (
            <div key={i} className={cardClassName + " space-y-4"}>
              <SkeletonText size="eyebrow" className="w-28" />
              {Array.from({ length: lines }).map((_, l) => (
                <div key={l} className="flex items-center justify-between gap-6">
                  <SkeletonText className={l % 2 ? "w-48" : "w-64"} />
                  <SkeletonText className="w-16" />
                </div>
              ))}
            </div>
          ))}
        </div>
        {side && (
          <div className="space-y-6">
            {[4, 3].map((lines, i) => (
              <div key={i} className={cardClassName + " space-y-3"}>
                <SkeletonText size="eyebrow" className="w-20" />
                {Array.from({ length: lines }).map((_, l) => (
                  <SkeletonText key={l} className={l % 2 ? "w-32" : "w-44"} />
                ))}
              </div>
            ))}
          </div>
        )}
      </div>
    </LoadingRegion>
  );
}

/** Form pages: title, intro line, labelled fields, a save button. */
export function AdminFormSkeleton({ label, fields = 5, wide = false }: { label: string; fields?: number; wide?: boolean }) {
  return (
    <LoadingRegion label={`Loading ${label}`} className={(wide ? "max-w-2xl" : "max-w-lg") + " space-y-8"}>
      <div className="space-y-3">
        <SkeletonText size="title" className="w-48" />
        <SkeletonText className="w-80 max-w-full" />
      </div>
      <div className="space-y-6">
        {Array.from({ length: fields }).map((_, i) => (
          <div key={i} className="space-y-2">
            <SkeletonText size="eyebrow" className={i % 2 ? "w-20" : "w-28"} />
            <Skeleton className={i === fields - 1 && fields > 3 ? "h-24 w-full" : "h-10 w-full"} />
          </div>
        ))}
      </div>
      <Skeleton className="h-12 w-32" />
    </LoadingRegion>
  );
}

/** Asset manager: upload area and a grid of image tiles. */
export function AdminGridSkeleton({ label }: { label: string }) {
  return (
    <LoadingRegion label={`Loading ${label}`} className="max-w-2xl space-y-8">
      <div className="space-y-3">
        <SkeletonText size="title" className="w-48" />
        <SkeletonText className="w-96 max-w-full" />
      </div>
      <Skeleton className="h-32 w-full" />
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="aspect-square" />
        ))}
      </div>
    </LoadingRegion>
  );
}

/** Overview: range switch, four KPI cards, the attention strip, charts and lists. */
export function AdminDashboardSkeleton() {
  return (
    <LoadingRegion label="Loading overview" className="space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-3">
          <SkeletonText size="title" className="w-36" />
          <SkeletonText className="w-96 max-w-full" />
        </div>
        <Skeleton className="h-9 w-52" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className={cardClassName + " space-y-3"}>
            <SkeletonText size="eyebrow" className="w-24" />
            <SkeletonText size="headline" className="w-32" />
            <SkeletonText size="eyebrow" className="w-36" />
          </div>
        ))}
      </div>
      <div className="grid gap-px border border-border bg-border sm:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="flex items-center justify-between gap-4 bg-background px-5 py-4">
            <SkeletonText className="w-32" />
            <SkeletonText size="title" className="w-8" />
          </div>
        ))}
      </div>
      <div className={cardClassName + " space-y-6"}>
        <div className="flex justify-between">
          <SkeletonText size="eyebrow" className="w-40" />
          <SkeletonText className="w-24" />
        </div>
        <div className="flex h-[220px] items-end gap-1.5">
          {[38, 52, 30, 64, 45, 72, 58, 40, 66, 80, 54, 47, 70, 62, 35, 76, 50, 68].map((h, i) => (
            <Skeleton key={i} className="flex-1" style={{ height: `${h}%` }} />
          ))}
        </div>
      </div>
      <div className="grid gap-8 lg:grid-cols-2">
        {Array.from({ length: 2 }).map((_, i) => (
          <div key={i} className={cardClassName + " space-y-4"}>
            <SkeletonText size="eyebrow" className="w-32" />
            {Array.from({ length: 5 }).map((_, l) => (
              <div key={l} className="flex items-center justify-between gap-4">
                <SkeletonText className={l % 2 ? "w-40" : "w-52"} />
                <SkeletonText className="w-16" />
              </div>
            ))}
          </div>
        ))}
      </div>
    </LoadingRegion>
  );
}

/** First load of the admin (the session check runs before the shell draws). */
export function AdminShellSkeleton() {
  return (
    <LoadingRegion label="Loading admin" className="flex min-h-dvh flex-1 flex-col">
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-border px-4 md:px-6">
        <Skeleton className="h-5 w-28" />
        <Skeleton className="h-3 w-20" />
      </div>
      <div className="flex flex-1">
        <div className="hidden w-56 shrink-0 space-y-4 border-r border-border px-4 py-8 md:block">
          {Array.from({ length: 10 }).map((_, i) => (
            <SkeletonText key={i} className={i % 3 ? "w-24" : "w-32"} />
          ))}
        </div>
        <div className="min-w-0 flex-1 p-4 sm:p-6 md:p-8">
          <TitleRow />
          {Array.from({ length: 6 }).map((_, r) => (
            <div key={r} className="flex gap-6 border-b border-border py-4">
              <SkeletonText className="w-28" />
              <SkeletonText className="w-40" />
              <SkeletonText className="ml-auto w-16" />
            </div>
          ))}
        </div>
      </div>
    </LoadingRegion>
  );
}
