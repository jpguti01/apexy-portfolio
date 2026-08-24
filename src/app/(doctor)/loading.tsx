import { Skeleton, SkeletonCard } from "@/components/ui/skeleton";

export default function DoctorLoading() {
  return (
    <div
      className="max-w-7xl mx-auto space-y-6 p-4 sm:p-6"
      aria-busy="true"
      aria-label="Carregando"
    >
      <div className="space-y-2">
        <Skeleton width="220px" height={32} />
        <Skeleton variant="text" width="320px" />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <SkeletonCard key={i} />
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-surface rounded-card border border-[var(--color-border)] p-5 space-y-3">
            <Skeleton width="180px" height={20} />
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="flex items-center gap-3 py-2">
                <Skeleton width={36} height={36} className="rounded-full" />
                <div className="flex-1 space-y-1.5">
                  <Skeleton variant="text" width="50%" />
                  <Skeleton variant="text" width="25%" />
                </div>
                <Skeleton width={64} height={24} />
              </div>
            ))}
          </div>
        </div>
        <div className="space-y-4">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      </div>
    </div>
  );
}
