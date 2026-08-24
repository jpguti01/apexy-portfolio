import { Skeleton, SkeletonCard } from "@/components/ui/skeleton";

export default function RootLoading() {
  return (
    <div
      className="min-h-screen flex items-start justify-center px-4 py-12"
      aria-busy="true"
      aria-label="Carregando"
    >
      <div className="w-full max-w-3xl space-y-6">
        <div className="space-y-2">
          <Skeleton width="220px" height={32} />
          <Skeleton variant="text" width="280px" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      </div>
    </div>
  );
}
