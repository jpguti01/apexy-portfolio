"use client";

import { useEffect, useRef, useState } from "react";
import { Search, BookOpen } from "lucide-react";
import { useLibrary, filterItems } from "@/lib/prescription-builder/library-provider";
import type { Tables } from "@/types/database";
import { cn } from "@/lib/utils";

type LibraryExercise = Tables<"exercise_library">;

interface Props {
  onPickLibrary: (ex: LibraryExercise) => void;
  onPickFree: (name: string) => void;
  onOpenLibrary: () => void;
}

export function ExerciseSearchInput({ onPickLibrary, onPickFree, onOpenLibrary }: Props) {
  const { exercises, loading } = useLibrary();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const results = filterItems(exercises, query, 6);

  useEffect(() => { setHighlight(0); }, [query]);

  function commitPick(ex: LibraryExercise) {
    onPickLibrary(ex);
    setQuery("");
    setOpen(false);
    setTimeout(() => inputRef.current?.focus(), 0);
  }

  function commitFree() {
    if (!query.trim()) return;
    onPickFree(query.trim());
    setQuery("");
    setOpen(false);
    setTimeout(() => inputRef.current?.focus(), 0);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") { e.preventDefault(); setHighlight((h) => Math.min(h + 1, results.length)); setOpen(true); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setHighlight((h) => Math.max(h - 1, 0)); }
    else if (e.key === "Enter") {
      e.preventDefault();
      if (results.length > 0 && highlight < results.length) commitPick(results[highlight]);
      else commitFree();
    }
    else if (e.key === "Escape") setOpen(false);
  }

  return (
    <div className="relative">
      <div className="relative">
        <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-text-muted" />
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
          onKeyDown={onKeyDown}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          placeholder={loading ? "Carregando biblioteca…" : "Adicionar exercício…"}
          disabled={loading}
          className="w-full bg-background border border-[var(--color-border)] rounded-input pl-8 pr-3 py-2 text-sm text-text-primary focus:outline-none focus:border-white/20 disabled:opacity-60"
        />
      </div>

      {open && (results.length > 0 || query.trim()) && (
        <div className="absolute left-0 right-0 top-full mt-1 z-30 bg-surface border border-[var(--color-border)] rounded-input shadow-lg overflow-hidden">
          {results.map((ex, i) => (
            <button
              key={ex.id}
              type="button"
              onMouseDown={(e) => { e.preventDefault(); commitPick(ex); }}
              onMouseEnter={() => setHighlight(i)}
              className={cn(
                "w-full text-left px-3 py-2 text-sm flex items-center justify-between gap-3",
                i === highlight ? "bg-[var(--material-control)]" : "hover:bg-[var(--material-card)]"
              )}
            >
              <div className="min-w-0">
                <p className="text-text-primary truncate">{ex.name}</p>
                <p className="text-[11px] text-text-muted mt-0.5">
                  {ex.muscle_group} · {ex.equipment ?? "—"}
                </p>
              </div>
              <span className="text-[11px] text-text-muted whitespace-nowrap">
                {ex.default_sets ? `${ex.default_sets}x${ex.default_reps ?? "—"}` : ""}
              </span>
            </button>
          ))}
          {query.trim() && results.length === 0 && (
            <button
              type="button"
              onMouseDown={(e) => { e.preventDefault(); commitFree(); }}
              className="w-full text-left px-3 py-2 text-xs text-text-muted hover:bg-[var(--material-card)]"
            >
              Pressione Enter pra criar <span className="text-text-primary font-medium">&quot;{query.trim()}&quot;</span> como exercício livre.
            </button>
          )}
          <button
            type="button"
            onMouseDown={(e) => { e.preventDefault(); onOpenLibrary(); setOpen(false); }}
            className="w-full text-left px-3 py-2 text-xs text-[#A855F7] border-t border-[var(--color-border)] hover:bg-[var(--material-card)] flex items-center gap-1.5"
          >
            <BookOpen size={11} /> Ver biblioteca completa →
          </button>
        </div>
      )}
    </div>
  );
}
