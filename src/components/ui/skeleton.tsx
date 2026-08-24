"use client";

import { cn } from "@/lib/utils";

interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "box" | "text";
  width?: string | number;
  height?: string | number;
}

export function Skeleton({ className, variant = "box", width, height, style, ...rest }: SkeletonProps) {
  return (
    <div
      className={cn(
        "relative overflow-hidden bg-[var(--material-control)] isolate",
        variant === "text" ? "rounded h-3" : "rounded-input",
        className
      )}
      style={{ width, height, ...style }}
      aria-hidden
      {...rest}
    >
      <span
        className="absolute inset-0 animate-[shimmer_1.4s_ease-in-out_infinite]"
        style={{
          background: "linear-gradient(90deg, transparent, var(--material-active), transparent)",
          backgroundSize: "200% 100%",
        }}
      />
      <style jsx global>{`
        @keyframes shimmer {
          0% { background-position: -100% 0; }
          100% { background-position: 100% 0; }
        }
      `}</style>
    </div>
  );
}

export function SkeletonCard({ className }: { className?: string }) {
  return (
    <div className={cn("bg-surface rounded-card border border-[var(--color-border)] p-5 space-y-3", className)}>
      <Skeleton width={28} height={28} className="rounded-full" />
      <Skeleton width="40%" height={24} />
      <Skeleton variant="text" width="70%" />
    </div>
  );
}

export function SkeletonRow({ cols = 5 }: { cols?: number }) {
  return (
    <div className="flex items-center gap-3 px-4 py-3">
      <Skeleton width={36} height={36} className="rounded-full flex-shrink-0" />
      {Array.from({ length: cols - 1 }).map((_, i) => (
        <Skeleton key={i} variant="text" className="flex-1" style={{ maxWidth: `${20 + (i * 10 % 40)}%` }} />
      ))}
    </div>
  );
}

export function SkeletonList({ rows = 4, cols = 5 }: { rows?: number; cols?: number }) {
  return (
    <div className="bg-surface rounded-card border border-[var(--color-border)] divide-y divide-[var(--color-hairline)]">
      {Array.from({ length: rows }).map((_, i) => (
        <SkeletonRow key={i} cols={cols} />
      ))}
    </div>
  );
}

export function SkeletonHeroPanel({ className }: { className?: string }) {
  return (
    <div className={cn("space-y-4 rounded-card border border-[var(--color-border)] bg-surface p-5", className)}>
      <Skeleton width={96} height={16} />
      <Skeleton width="70%" height={32} />
      <Skeleton variant="text" width="85%" />
      <Skeleton variant="text" width="55%" />
    </div>
  );
}

export function SkeletonStat({ className }: { className?: string }) {
  return (
    <div className={cn("space-y-2 rounded-card border border-[var(--color-border)] bg-surface p-4", className)}>
      <Skeleton width={40} height={16} />
      <Skeleton width={72} height={28} />
      <Skeleton variant="text" width="60%" />
    </div>
  );
}

export function SkeletonAvatar({ size = 32, className }: { size?: number; className?: string }) {
  return <Skeleton width={size} height={size} className={cn("rounded-full", className)} />;
}

export function SkeletonText({ lines = 3, className }: { lines?: number; className?: string }) {
  return (
    <div className={cn("space-y-2", className)}>
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton
          key={i}
          variant="text"
          width={i === lines - 1 ? "65%" : "100%"}
        />
      ))}
    </div>
  );
}

export function SkeletonTableRow({ cols = 5 }: { cols?: number }) {
  return <SkeletonRow cols={cols} />;
}

export function SkeletonChartArea({ className }: { className?: string }) {
  return (
    <div className={cn("rounded-card border border-[var(--color-border)] bg-surface p-4", className)}>
      <Skeleton width="35%" height={18} />
      <Skeleton width="100%" height={180} className="mt-4" />
    </div>
  );
}
