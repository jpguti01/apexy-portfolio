"use client";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface Props {
  page: number;
  totalPages: number;
}

export function Pagination({ page, totalPages }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  if (totalPages <= 1) return null;

  const goTo = (p: number) => {
    const params = new URLSearchParams(searchParams?.toString() ?? "");
    if (p === 1) params.delete("page");
    else params.set("page", p.toString());
    router.push(`${pathname}?${params.toString()}`);
  };

  // Janela de até 5 páginas ao redor da atual
  const tentativeStart = Math.max(1, page - 2);
  const end = Math.min(totalPages, tentativeStart + 4);
  const start = Math.max(1, end - 4);

  const pages: number[] = [];
  for (let i = start; i <= end; i++) pages.push(i);

  return (
    <nav className="flex items-center justify-center gap-1 mt-8" aria-label="Paginação">
      <button
        type="button"
        onClick={() => goTo(page - 1)}
        disabled={page <= 1}
        className="p-2 rounded-full text-text-muted disabled:opacity-30 hover:text-text-primary"
        aria-label="Página anterior"
      >
        <ChevronLeft size={14} />
      </button>
      {start > 1 && (
        <>
          <button
            type="button"
            onClick={() => goTo(1)}
            className="w-8 h-8 rounded-full text-xs hover:bg-[var(--material-control)]"
          >
            1
          </button>
          {start > 2 && <span className="text-text-muted text-xs">…</span>}
        </>
      )}
      {pages.map((p) => (
        <button
          key={p}
          type="button"
          onClick={() => goTo(p)}
          className={`w-8 h-8 rounded-full text-xs transition-colors ${
            p === page
              ? "bg-brand-primary text-bg-app font-medium"
              : "text-text-muted hover:text-text-primary hover:bg-[var(--material-control)]"
          }`}
          aria-current={p === page ? "page" : undefined}
        >
          {p}
        </button>
      ))}
      {end < totalPages && (
        <>
          {end < totalPages - 1 && <span className="text-text-muted text-xs">…</span>}
          <button
            type="button"
            onClick={() => goTo(totalPages)}
            className="w-8 h-8 rounded-full text-xs hover:bg-[var(--material-control)]"
          >
            {totalPages}
          </button>
        </>
      )}
      <button
        type="button"
        onClick={() => goTo(page + 1)}
        disabled={page >= totalPages}
        className="p-2 rounded-full text-text-muted disabled:opacity-30 hover:text-text-primary"
        aria-label="Próxima página"
      >
        <ChevronRight size={14} />
      </button>
    </nav>
  );
}
