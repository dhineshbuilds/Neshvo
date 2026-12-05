import { Skeleton } from "@/components/ui/skeleton";

export function PageSkeleton({ kind = "overview" }: { kind?: "overview" | "replies" | "stories" | "leads" }) {
  const threeCards = kind === "stories" || kind === "leads";
  return (
    <div role="status" aria-label="Loading your page" className="page-skeleton space-y-6">
      <span className="sr-only">Loading your page. Please wait.</span>
      <div aria-hidden="true" className="space-y-6">
        {/* Header skeleton */}
        <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-[#D4E3FA]">
          <div className="space-y-2.5">
            <div className="flex items-center gap-3">
              <Skeleton className="h-9 w-52" />
              <Skeleton className="h-6 w-24 rounded-full" />
            </div>
            <Skeleton className="h-4 w-80 max-w-full" />
            <div className="flex flex-wrap items-center gap-4 pt-1">
              <Skeleton className="h-3.5 w-28" />
              <Skeleton className="h-3.5 w-24" />
              <Skeleton className="h-3.5 w-32" />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Skeleton className="h-10 w-24" />
            <Skeleton className="h-10 w-36" />
          </div>
        </div>

        {/* KPI Cards skeleton */}
        <div className={`grid gap-4 ${threeCards ? "grid-cols-1 sm:grid-cols-3" : "grid-cols-2 lg:grid-cols-4"}`}>
          {Array.from({ length: threeCards ? 3 : 4 }, (_, i) => (
            <div key={i} className="rounded-2xl border border-[#D4E3FA] bg-white p-5 space-y-3 shadow-2xs">
              <Skeleton className="h-3.5 w-24" />
              <Skeleton className="h-8 w-20" />
              <Skeleton className="h-3 w-28" />
            </div>
          ))}
        </div>

        {/* Body skeleton */}
        {kind === "overview" ? (
          <div className="rounded-2xl border border-[#D4E3FA] bg-white p-5 space-y-5 shadow-2xs">
            <div className="flex items-center justify-between gap-4">
              <Skeleton className="h-5 w-44" />
              <Skeleton className="h-8 w-36" />
            </div>
            <Skeleton className="h-64 w-full" />
            <div className="space-y-2.5 pt-1">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          </div>
        ) : kind === "leads" ? (
          <div className="rounded-2xl border border-[#D4E3FA] bg-white p-5 space-y-4 shadow-2xs">
            <div className="flex items-center justify-between gap-4">
              <Skeleton className="h-10 w-64" />
              <Skeleton className="h-10 w-28" />
            </div>
            {[0, 1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="rounded-2xl border border-[#D4E3FA] bg-white p-5 space-y-4 shadow-2xs">
                <Skeleton className="h-14 w-14" />
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-24 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
