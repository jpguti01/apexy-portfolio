"use client";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { Star } from "lucide-react";
import type { ReviewSort } from "@/lib/marketplace/review-filters-url";

interface Props {
  currentSort: ReviewSort;
  currentStars: number[];
}

const SORT_LABELS: Record<ReviewSort, string> = {
  recent: "Mais recentes",
  oldest: "Mais antigas",
  highest: "Maior nota",
  lowest: "Menor nota",
};

export function ReviewsFilters({ currentSort, currentStars }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function buildUrl(updates: { sort?: ReviewSort; stars?: number[] }) {
    const params = new URLSearchParams(searchParams.toString());
    if (updates.sort) params.set("sort", updates.sort);
    if (updates.stars) {
      if (updates.stars.length > 0) params.set("stars", updates.stars.sort().reverse().join(","));
      else params.delete("stars");
    }
    params.delete("page");
    return `${pathname}?${params.toString()}`;
  }

  function toggleStar(n: number) {
    const next = currentStars.includes(n)
      ? currentStars.filter((s) => s !== n)
      : [...currentStars, n];
    router.push(buildUrl({ stars: next }));
  }

  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-4">
      <div className="flex items-center gap-2">
        <span className="text-xs text-text-muted">Ordenar:</span>
        <select
          value={currentSort}
          onChange={(e) => router.push(buildUrl({ sort: e.target.value as ReviewSort }))}
          className="bg-[var(--material-control)] border border-[var(--color-border)] rounded-input px-2 py-1 text-xs"
        >
          {(Object.entries(SORT_LABELS) as [ReviewSort, string][]).map(([v, label]) => (
            <option key={v} value={v}>{label}</option>
          ))}
        </select>
      </div>
      <div className="flex items-center gap-1.5 flex-wrap">
        <span className="text-xs text-text-muted">Filtrar:</span>
        {[5, 4, 3, 2, 1].map((n) => {
          const active = currentStars.includes(n);
          return (
            <button
              key={n}
              type="button"
              onClick={() => toggleStar(n)}
              className={`inline-flex items-center gap-0.5 rounded-full border px-2 py-0.5 text-[11px] transition-colors ${
                active
                  ? "bg-yellow-400/15 border-yellow-400/40 text-yellow-300"
                  : "bg-[var(--material-control)] border-[var(--color-border)] text-text-muted hover:bg-[var(--material-control)]"
              }`}
              aria-pressed={active}
            >
              <span>{n}</span>
              <Star size={10} className={active ? "fill-yellow-400 text-yellow-400" : ""} />
            </button>
          );
        })}
      </div>
    </div>
  );
}
