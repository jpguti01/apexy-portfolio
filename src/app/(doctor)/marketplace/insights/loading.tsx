import { Skeleton, SkeletonCard } from "@/components/ui/skeleton";

export default function InsightsLoading() {
  return (
    <div
      className="max-w-7xl mx-auto space-y-6 p-4 sm:p-6"
      aria-busy="true"
      aria-label="Carregando insights"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="space-y-2">
          <Skeleton width="240px" height={32} />
          <Skeleton variant="text" width="320px" />
        </div>
        <div className="flex gap-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} width={56} height={32} />
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <div
            key={i}
            className="bg-surface rounded-card border border-[var(--color-border)] p-4 space-y-2"
          >
            <Skeleton variant="text" width="60%" />
            <Skeleton width="70%" height={28} />
            <Skeleton variant="text" width="40%" />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-surface rounded-card border border-[var(--color-border)] p-5">
          <Skeleton width="180px" height={20} className="mb-4" />
          <div className="grid grid-cols-12 gap-1">
            {Array.from({ length: 7 * 12 }).map((_, i) => (
              <div
                key={i}
                className="aspect-square rounded-sm bg-[var(--material-control)] animate-pulse"
                style={{ animationDelay: `${(i % 24) * 12}ms` }}
              />
            ))}
          </div>
        </div>
        <SkeletonCard />
      </div>
    </div>
  );
}
