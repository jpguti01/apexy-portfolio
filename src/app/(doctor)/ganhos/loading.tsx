import { Skeleton, SkeletonCard, SkeletonList } from "@/components/ui/skeleton";

export default function GanhosLoading() {
  return (
    <div
      className="max-w-7xl mx-auto space-y-6 p-4 sm:p-6"
      aria-busy="true"
      aria-label="Carregando ganhos"
    >
      <div className="space-y-2">
        <Skeleton width="160px" height={32} />
        <Skeleton variant="text" width="320px" />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="bg-surface rounded-card border border-[var(--color-border)] p-4 space-y-2"
          >
            <Skeleton width={20} height={20} className="rounded-full" />
            <Skeleton variant="text" width="50%" />
            <Skeleton width="80%" height={28} />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-surface rounded-card border border-[var(--color-border)] p-5">
          <div className="flex items-center justify-between mb-4">
            <Skeleton width="180px" height={20} />
            <Skeleton width={80} height={24} />
          </div>
          <div className="flex items-end gap-2 h-32">
            {Array.from({ length: 12 }).map((_, i) => (
              <div
                key={i}
                className="flex-1 bg-[var(--material-control)] animate-pulse rounded-t"
                style={{ height: `${30 + ((i * 23) % 70)}%` }}
              />
            ))}
          </div>
        </div>
        <SkeletonCard />
      </div>

      <SkeletonList rows={5} cols={5} />
    </div>
  );
}
