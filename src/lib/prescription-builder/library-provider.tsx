"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Tables } from "@/types/database";

type FoodLibraryItem = Tables<"food_library">;
type ExerciseLibraryItem = Tables<"exercise_library">;

interface LibraryState {
  foods: FoodLibraryItem[];
  exercises: ExerciseLibraryItem[];
  loading: boolean;
}

const LibraryContext = createContext<LibraryState | null>(null);

interface ProviderProps {
  children: ReactNode;
  kind: "nutrition" | "workout" | "both";
}

export function LibraryProvider({ children, kind }: ProviderProps) {
  const [state, setState] = useState<LibraryState>({ foods: [], exercises: [], loading: true });

  useEffect(() => {
    const supabase = createClient();
    const promises: Promise<void>[] = [];

    // Supabase REST tem max_rows cap (default 1000) que ignora .order single-shot.
    // Paginamos client-side acumulando até esgotar — biblioteca já tem 3.5k+ itens.
    if (kind === "nutrition" || kind === "both") {
      promises.push((async () => {
        const all: FoodLibraryItem[] = [];
        for (let from = 0; from < 20000; from += 1000) {
          const { data } = await supabase
            .from("food_library")
            .select("*")
            .eq("needs_review", false)
            .order("name")
            .range(from, from + 999);
          if (!data || data.length === 0) break;
          all.push(...data);
          if (data.length < 1000) break;
        }
        setState((prev) => ({ ...prev, foods: all }));
      })());
    }

    if (kind === "workout" || kind === "both") {
      promises.push((async () => {
        const all: ExerciseLibraryItem[] = [];
        for (let from = 0; from < 20000; from += 1000) {
          const { data } = await supabase
            .from("exercise_library")
            .select("*")
            .order("name")
            .range(from, from + 999);
          if (!data || data.length === 0) break;
          all.push(...data);
          if (data.length < 1000) break;
        }
        setState((prev) => ({ ...prev, exercises: all }));
      })());
    }

    Promise.all(promises).finally(() => {
      setState((prev) => ({ ...prev, loading: false }));
    });
  }, [kind]);

  return <LibraryContext.Provider value={state}>{children}</LibraryContext.Provider>;
}

export function useLibrary(): LibraryState {
  const ctx = useContext(LibraryContext);
  if (!ctx) throw new Error("useLibrary must be used inside <LibraryProvider>");
  return ctx;
}

export function filterItems<T extends { name: string }>(items: T[], query: string, limit = 6): T[] {
  if (!query.trim()) return items.slice(0, limit);
  const q = query.toLowerCase().trim();
  const startsWith: T[] = [];
  const includes: T[] = [];
  for (const item of items) {
    const n = item.name.toLowerCase();
    if (n.startsWith(q)) startsWith.push(item);
    else if (n.includes(q)) includes.push(item);
    if (startsWith.length + includes.length >= limit * 2) break;
  }
  return [...startsWith, ...includes].slice(0, limit);
}
