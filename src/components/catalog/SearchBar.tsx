'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useState, useTransition } from 'react';
import { Search, SlidersHorizontal } from 'lucide-react';

export function SearchBar({
  initialQ = '',
  onOpenFilters,
}: {
  initialQ?: string;
  onOpenFilters?: () => void;
}) {
  const router = useRouter();
  const params = useSearchParams();
  const [q, setQ] = useState(initialQ);
  const [, startTransition] = useTransition();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = q.trim();
    const sp = new URLSearchParams(params?.toString() ?? '');
    if (trimmed) sp.set('q', trimmed);
    else sp.delete('q');
    startTransition(() => router.push(`/catalogo/buscar?${sp.toString()}`));
  }

  return (
    <form onSubmit={submit} className="px-4 py-3 flex gap-2 items-center">
      <div className="flex-1 relative">
        <Search
          size={16}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted"
        />
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Buscar vídeos, receitas, treinos..."
          className="w-full pl-9 pr-3 py-2.5 bg-app-bg2 border border-border-subtle rounded-full text-[13.5px] text-text-primary placeholder:text-text-muted focus:outline-none focus:border-brand-accent/60"
        />
      </div>
      {onOpenFilters && (
        <button
          type="button"
          onClick={onOpenFilters}
          className="p-2.5 bg-app-bg2 border border-border-subtle rounded-full text-text-muted hover:text-text-primary"
          aria-label="Filtros"
        >
          <SlidersHorizontal size={16} />
        </button>
      )}
    </form>
  );
}
