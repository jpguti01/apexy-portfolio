"use client";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { ArrowDownUp } from "lucide-react";

const OPTIONS = [
  { value: "relevance", label: "Relevância" },
  { value: "top_rated", label: "Mais experientes" },
  { value: "newest", label: "Mais novos" },
  { value: "cheapest", label: "Menor preço" },
] as const;

export function SortDropdown() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const current = searchParams?.get("sort") ?? "relevance";

  const change = (next: string) => {
    const params = new URLSearchParams(searchParams?.toString() ?? "");
    if (next === "relevance") params.delete("sort");
    else params.set("sort", next);
    params.delete("page"); // reset paginacao ao trocar sort
    router.push(`${pathname}?${params.toString()}`);
  };

  return (
    <label className="inline-flex items-center gap-2 text-xs">
      <ArrowDownUp size={12} className="text-text-muted" aria-hidden />
      <span className="text-text-muted">Ordenar:</span>
      <select
        value={current}
        onChange={(e) => change(e.target.value)}
        className="bg-[var(--material-control)] border border-[var(--color-border)] rounded-full px-3 py-1 text-xs"
        aria-label="Ordenar resultados"
      >
        {OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}
