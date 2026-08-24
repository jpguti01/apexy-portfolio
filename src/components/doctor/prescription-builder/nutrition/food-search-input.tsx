// src/components/doctor/prescription-builder/nutrition/food-search-input.tsx
"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { BookOpen, Lock, Search } from "lucide-react";
import { useLibrary, filterItems } from "@/lib/prescription-builder/library-provider";
import { brandFaviconUrl, brandLocalLogoUrl } from "@/lib/food-library/brand-domains";
import { formatPortionRef } from "@/lib/food-library/format-portion";
import type { Tables } from "@/types/database";
import { cn } from "@/lib/utils";

type LibraryFood = Tables<"food_library">;

interface Props {
  onPickLibrary: (food: LibraryFood) => void;
  onPickFree: (name: string) => void;
  onOpenLibrary: () => void;
  /** Top N nomes (lowercase) de alimentos usados pelo doctor recentemente.
   *  Quando passado, alimenta a seção "Usados recentemente" exibida com input vazio. */
  recentFoodNames?: string[];
}

const MACRO_COLORS = {
  protein: "212 245 106",
  carbs: "245 158 11",
  fat: "236 72 153",
} as const;

export function FoodSearchInput({ onPickLibrary, onPickFree, onOpenLibrary, recentFoodNames }: Props) {
  const { foods, loading } = useLibrary();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(0);
  const [mounted, setMounted] = useState(false);
  const [dropdownPos, setDropdownPos] = useState<{ top: number; left: number; width: number } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { setMounted(true); }, []);

  // Resolve "usados recentemente" → resolve nomes (lowercase) pra foods reais da
  // biblioteca, preservando a ordem do array (já vem sort by frequency desc).
  const recentFoods = useMemo(() => {
    if (!recentFoodNames || recentFoodNames.length === 0) return [] as LibraryFood[];
    const byName = new Map<string, LibraryFood>();
    for (const f of foods) {
      const key = f.name.toLowerCase();
      // Prefere primeiro match (sort by name asc da library); evita brand variants tomando lugar
      if (!byName.has(key)) byName.set(key, f);
    }
    const out: LibraryFood[] = [];
    for (const name of recentFoodNames) {
      const food = byName.get(name);
      if (food) out.push(food);
      if (out.length >= 8) break;
    }
    return out;
  }, [foods, recentFoodNames]);

  // Mais resultados quando há busca pra dar visão melhor
  const results = filterItems(foods, query, query.trim() ? 8 : 5);
  // No estado vazio (sem query) e tendo histórico, prioriza os recentes — exclui
  // os que já vão aparecer em "recentes" pra não duplicar o item.
  const isEmptyState = !query.trim();
  const recentIdsSet = useMemo(() => new Set(recentFoods.map((f) => f.id)), [recentFoods]);
  const generalResults = isEmptyState
    ? results.filter((f) => !recentIdsSet.has(f.id))
    : results;

  // Lista linear pra navegação por teclado: recentes primeiro (no empty state) + gerais
  const navList = isEmptyState ? [...recentFoods, ...generalResults] : results;

  useEffect(() => { setHighlight(0); }, [query]);

  /** Posiciona o dropdown logo abaixo do input usando rect medido — portal sai
   * do `overflow-hidden` do MealCard pra não cortar a lista. */
  const updatePosition = useCallback(() => {
    if (!inputRef.current) return;
    const rect = inputRef.current.getBoundingClientRect();
    setDropdownPos({ top: rect.bottom + 4, left: rect.left, width: rect.width });
  }, []);

  useEffect(() => {
    if (!open) return;
    updatePosition();
    window.addEventListener("scroll", updatePosition, true);
    window.addEventListener("resize", updatePosition);
    return () => {
      window.removeEventListener("scroll", updatePosition, true);
      window.removeEventListener("resize", updatePosition);
    };
  }, [open, updatePosition]);

  function commitPick(food: LibraryFood) {
    onPickLibrary(food);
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
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlight((h) => Math.min(h + 1, navList.length));
      setOpen(true);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlight((h) => Math.max(h - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (navList.length > 0 && highlight < navList.length) commitPick(navList[highlight]);
      else commitFree();
    } else if (e.key === "Escape") {
      setOpen(false);
    }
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
          onBlur={() => setTimeout(() => setOpen(false), 200)}
          placeholder={loading ? "Carregando biblioteca…" : "Adicionar alimento — busque por nome ou marca"}
          disabled={loading}
          className="w-full bg-background border border-[var(--color-border)] rounded-input pl-8 pr-3 py-2 text-sm text-text-primary focus:outline-none focus:border-white/20 disabled:opacity-60"
        />
      </div>

      {open && mounted && dropdownPos && (navList.length > 0 || query.trim()) && createPortal(
        <div
          className="fixed z-[200] bg-surface border border-[var(--color-border)] rounded-input shadow-2xl flex flex-col"
          style={{
            top: dropdownPos.top,
            left: dropdownPos.left,
            width: dropdownPos.width,
            maxHeight: "min(60vh, 480px)",
          }}
          onMouseDown={(e) => e.preventDefault()}
        >
          <div className="overflow-y-auto flex-1">
            {/* Seção "Usados recentemente" — só no estado vazio com histórico */}
            {isEmptyState && recentFoods.length > 0 && (
              <>
                <div className="px-3 py-1.5 text-[9px] uppercase tracking-widest text-text-muted/70 bg-[var(--color-bg2)] border-b border-[var(--color-hairline)] flex items-center gap-1.5">
                  <span>Usados recentemente</span>
                  <span className="text-text-muted/40">· você</span>
                </div>
                {recentFoods.map((f, i) => (
                  <FoodResultRow
                    key={f.id}
                    food={f}
                    active={i === highlight}
                    query={query}
                    onMouseEnter={() => setHighlight(i)}
                    onPick={() => commitPick(f)}
                  />
                ))}
                {generalResults.length > 0 && (
                  <div className="px-3 py-1.5 text-[9px] uppercase tracking-widest text-text-muted/70 bg-[var(--color-bg2)] border-y border-[var(--color-hairline)]">
                    Catálogo
                  </div>
                )}
              </>
            )}
            {/* Resultados gerais (sem header em busca normal; com header quando há recentes) */}
            {generalResults.map((f, i) => {
              const navIdx = (isEmptyState ? recentFoods.length : 0) + i;
              return (
                <FoodResultRow
                  key={f.id}
                  food={f}
                  active={navIdx === highlight}
                  query={query}
                  onMouseEnter={() => setHighlight(navIdx)}
                  onPick={() => commitPick(f)}
                />
              );
            })}

            {query.trim() && results.length === 0 && (
              <button
                type="button"
                onMouseDown={(e) => { e.preventDefault(); commitFree(); }}
                className="w-full text-left px-3 py-2 text-xs text-text-muted hover:bg-[var(--material-card)]"
              >
                Pressione Enter pra criar <span className="text-text-primary font-medium">&quot;{query.trim()}&quot;</span> como alimento livre.
              </button>
            )}
          </div>

          <button
            type="button"
            onMouseDown={(e) => { e.preventDefault(); onOpenLibrary(); setOpen(false); }}
            className="w-full text-left px-3 py-2 text-xs text-brand-primary border-t border-[var(--color-border)] hover:bg-[var(--material-card)] flex items-center gap-1.5 flex-shrink-0 bg-surface rounded-b-input"
          >
            <BookOpen size={11} /> Ver biblioteca completa →
          </button>
        </div>,
        document.body,
      )}
    </div>
  );
}

interface RowProps {
  food: LibraryFood;
  active: boolean;
  query: string;
  onMouseEnter: () => void;
  onPick: () => void;
}

function FoodResultRow({ food, active, query, onMouseEnter, onPick }: RowProps) {
  const protein = Number(food.protein_g) || 0;
  const fat = Number(food.fat_g) || 0;
  const carbs = Number(food.carbs_g) || 0;
  const totalKcal = protein * 4 + fat * 9 + carbs * 4;
  const pPct = totalKcal > 0 ? (protein * 4 / totalKcal) * 100 : 0;
  const fPct = totalKcal > 0 ? (fat * 9 / totalKcal) * 100 : 0;
  const cPct = totalKcal > 0 ? (carbs * 4 / totalKcal) * 100 : 0;

  const isPro = food.required_tier === "pro" || food.required_tier === "master";
  const localLogo = food.brand ? brandLocalLogoUrl(food.brand) : null;
  const fav = food.brand ? brandFaviconUrl(food.brand) : null;
  const brandLogo = localLogo || fav;

  return (
    <button
      type="button"
      onMouseDown={(e) => { e.preventDefault(); onPick(); }}
      onMouseEnter={onMouseEnter}
      className={cn(
        "w-full text-left px-3 py-2 text-sm flex items-center gap-3 border-b border-[var(--color-hairline)] last:border-b-0 transition-colors",
        active ? "bg-[var(--material-control)]" : "hover:bg-[var(--material-card)]"
      )}
    >
      {/* Avatar — imagem do produto OFF ou placeholder neutro */}
      <div className="w-10 h-10 flex-shrink-0 rounded-md overflow-hidden bg-background border border-[var(--color-border)] flex items-center justify-center">
        {food.image_url ? (

          <img
            src={food.image_url}
            alt=""
            loading="lazy"
            decoding="async"
            className="max-w-full max-h-full object-contain p-0.5"
          />
        ) : (
          <span className="text-[8px] uppercase tracking-widest text-text-muted/40">—</span>
        )}
      </div>

      {/* Centro: nome + marca + meta */}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-text-primary truncate">
            <Highlight text={food.name} q={query} />
          </span>
          {food.brand && (
            <span className="inline-flex items-center gap-1 text-[9px] uppercase tracking-wider rounded px-1 py-0.5 flex-shrink-0 bg-[var(--color-bg2)] border border-[var(--color-border)] text-text-muted">
              {brandLogo && (

                <img src={brandLogo} alt="" width={9} height={9} loading="lazy" className="rounded-sm flex-shrink-0 object-contain" />
              )}
              {food.brand}
            </span>
          )}
          {isPro && (
            <span className="inline-flex items-center gap-0.5 text-[9px] uppercase tracking-wider text-[#EAB308] bg-[#EAB308]/10 border border-[#EAB308]/30 rounded px-1 py-0.5 flex-shrink-0">
              <Lock size={8} />Pro
            </span>
          )}
        </div>
        <div className="flex items-center gap-2 mt-1">
          <span className="text-[10px] text-text-muted">
            {food.category ? `${food.category}` : ""}
            {` · ${formatPortionRef(food)}`}
          </span>
        </div>
        {/* Macro mini-bar + valores */}
        {totalKcal > 0 && (
          <div className="flex items-center gap-2 mt-1.5">
            <div className="flex h-1 rounded-full overflow-hidden bg-[var(--color-hairline)]/40 w-24 flex-shrink-0">
              {pPct > 0 && <div style={{ width: `${pPct}%`, background: `rgb(${MACRO_COLORS.protein})` }} />}
              {fPct > 0 && <div style={{ width: `${fPct}%`, background: `rgb(${MACRO_COLORS.fat})` }} />}
              {cPct > 0 && <div style={{ width: `${cPct}%`, background: `rgb(${MACRO_COLORS.carbs})` }} />}
            </div>
            <div className="flex items-center gap-1.5 text-[10px] tabular-nums">
              <span style={{ color: `rgb(${MACRO_COLORS.protein})` }}>P {protein.toFixed(1)}</span>
              <span style={{ color: `rgb(${MACRO_COLORS.fat})` }}>L {fat.toFixed(1)}</span>
              <span style={{ color: `rgb(${MACRO_COLORS.carbs})` }}>C {carbs.toFixed(1)}</span>
            </div>
          </div>
        )}
      </div>

      {/* kcal grande */}
      <div className="text-right flex-shrink-0">
        <p className="text-sm font-semibold text-text-primary tabular-nums leading-none">
          {Math.round(Number(food.calories) || 0)}
        </p>
        <p className="text-[9px] uppercase tracking-widest text-text-muted/70 mt-0.5">kcal</p>
      </div>
    </button>
  );
}

function Highlight({ text, q }: { text: string; q: string }) {
  const term = q.trim();
  if (!term) return <>{text}</>;
  const idx = text.toLowerCase().indexOf(term.toLowerCase());
  if (idx === -1) return <>{text}</>;
  return (
    <>
      {text.slice(0, idx)}
      <mark className="bg-brand-primary-soft-30 text-brand-primary rounded px-0.5">
        {text.slice(idx, idx + term.length)}
      </mark>
      {text.slice(idx + term.length)}
    </>
  );
}
