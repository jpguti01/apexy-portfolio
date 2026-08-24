import { Skeleton } from "@/components/ui/skeleton";

export default function ConquistasLoading() {
  return (
    <div
      className="max-w-3xl mx-auto px-4 md:px-6 pt-8 md:pt-10 pb-40 space-y-6"
      aria-busy="true"
      aria-label="Carregando conquistas"
    >
      <div className="space-y-2">
        <Skeleton width="180px" height={32} />
        <Skeleton variant="text" width="280px" />
      </div>

      {/* Hero gigante */}
      <div className="bg-surface rounded-cardLg border border-[var(--color-border)] p-6 sm:p-8">
        <div className="flex flex-col items-center gap-4">
          <Skeleton width={120} height={120} className="rounded-full" />
          <Skeleton width="200px" height={28} />
          <Skeleton variant="text" width="160px" />
          <div className="grid grid-cols-3 gap-6 w-full mt-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="text-center space-y-1.5">
                <Skeleton width="60%" height={24} className="mx-auto" />
                <Skeleton variant="text" width="80%" className="mx-auto" />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Grid de conquistas */}
      <div className="space-y-3">
        <Skeleton width="200px" height={20} />
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {Array.from({ length: 12 }).map((_, i) => (
            <div
              key={i}
              className="bg-surface rounded-card border border-[var(--color-border)] p-4 space-y-2 aspect-[3/4]"
            >
              <Skeleton width={40} height={40} className="rounded-full mx-auto" />
              <Skeleton variant="text" width="80%" className="mx-auto" />
              <Skeleton variant="text" width="60%" className="mx-auto" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
