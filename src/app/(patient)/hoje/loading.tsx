import { HeroSkeleton } from "@/components/patient/_primitives/hero-skeleton";
import { Skeleton, SkeletonCard } from "@/components/ui/skeleton";

/**
 * /hoje loading state — usa HeroSkeleton primitive pra zero layout shift
 * enquanto o server fetch resolve. Apex Excellence Fase 2A.0 PR 6.
 */
export default function Loading() {
  return (
    <div className="md:hidden px-4 pt-[env(safe-area-inset-top)] pb-24 space-y-6 max-w-md mx-auto bg-app-bg min-h-screen">
      <HeroSkeleton withHero />
      <div className="grid grid-cols-2 gap-3">
        <Skeleton height={96} className="rounded-card" />
        <Skeleton height={96} className="rounded-card" />
      </div>
      <SkeletonCard />
      <SkeletonCard />
    </div>
  );
}
