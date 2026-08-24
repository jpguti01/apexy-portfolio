import { Skeleton, SkeletonCard, SkeletonList } from "@/components/ui/skeleton";

export default function AdminLoading() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Carregando">
      <div className="flex items-center justify-between gap-4">
        <div className="space-y-2">
          <Skeleton width="240px" height={32} />
          <Skeleton variant="text" width="360px" />
        </div>
        <Skeleton width={120} height={36} />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <SkeletonCard key={i} />
        ))}
      </div>

      <SkeletonList rows={6} cols={5} />
    </div>
  );
}
