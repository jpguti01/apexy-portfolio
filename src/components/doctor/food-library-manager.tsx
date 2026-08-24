"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useTransition, type Dispatch, type RefObject, type SetStateAction } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useWindowVirtualizer } from "@tanstack/react-virtual";
import {
  Apple, ArrowLeftRight, Beef, Carrot, ChefHat, Check, Cherry, Cookie, Droplet, FileSpreadsheet, Filter, Flame,
  GlassWater, Globe, LayoutGrid, List, Loader2, Lock, Milk, MoreHorizontal, MoreVertical,
  Pencil, Pill, Plus, Search, Sparkles, Star, Trash2, TrendingUp, UtensilsCrossed,
  Wheat, X, type LucideIcon,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Tables } from "@/types/database";
import type { Tier } from "@/lib/tiers";
import { hasAtLeastTier } from "@/lib/tiers";
import { brandFaviconUrl, brandLocalLogoUrl, brandSlug } from "@/lib/food-library/brand-domains";
import { formatPortionRef } from "@/lib/food-library/format-portion";
import { AllBrandsDrawer } from "./all-brands-drawer";
import { ApexyIconBadge, apexyIconToneFromRgb } from "@/components/brand/apexy-icon-badge";
import { CountUp } from "./dashboard/count-up";
import { FoodCompareModal } from "./food-compare-modal";
import { FoodCsvImportModal } from "./food-csv-import";
import { FoodDetailModal } from "./food-detail-modal";
import { FoodLibraryTour, type TourStep } from "./food-library-tour";
import { RecipeBuilderModal, type EditingRecipe } from "./recipe-builder-modal";
import { UpgradeProBrandModal } from "./upgrade-pro-brand-modal";

const TOUR_STEPS: TourStep[] = [
  {
    targetId: "food-search",
    title: "Busca rica por nome ou marca",
    description: "Digite o nome do alimento (ex: 'pão integral') ou a marca (ex: 'Wickbold'). Resultados mostram foto, macros visuais e brand chip — clique pra ver detalhe completo.",
    position: "bottom",
  },
  {
    targetId: "food-targets",
    title: "Filtros rápidos por target nutricional",
    description: "Filtre só itens com alta proteína, baixa caloria, alto fibra ou baixo sódio. Combine targets pra refinar (AND lógico).",
    position: "bottom",
  },
  {
    targetId: "food-categories",
    title: "Categorias com ícones semânticos",
    description: "Filtre por Proteínas, Carboidratos, Gorduras, Frutas, etc. O número ao lado mostra quantos itens cada categoria tem no escopo atual.",
    position: "bottom",
  },
  {
    targetId: "food-brands",
    title: "Marcas em destaque + drawer completo",
    description: "Top 10 marcas no catálogo. Clique numa marca pra abrir a brand page com hero, stats agregados e lista de produtos. Use \"Ver todas\" pra explorar 1.000+ marcas.",
    position: "bottom",
  },
  {
    targetId: "food-compare",
    title: "Comparar 2-3 alimentos lado a lado",
    description: "Ative o modo Comparar, marque até 3 itens com checkbox, e veja macros lado a lado com diff visual (verde = melhor, vermelho = pior). Útil pra escolher entre Wickbold vs Pullman vs Plus Vita, por exemplo.",
    position: "bottom",
  },
];

type Food = Tables<"food_library">;

interface Props {
  doctorId: string | null;
  initialFoods: Food[];
  initialTotal: number;
  usageByName?: Record<string, number>;
  doctorTier?: Tier;
  includeUnverified?: boolean;
}

const CATEGORIES = ["Proteínas","Carboidratos","Gorduras","Legumes","Frutas","Laticínios","Bebidas","Suplementos","Refeição","Outros"];
const UNITS = ["g","ml","unidade","colher","copo","fatia","xícara"];
const FAVORITES_KEY = "apex-food-favorites-v1";
const VIEW_MODE_KEY = "apex-food-view-mode-v1";
const FOOD_PAGE_SIZE = 120;

const CATEGORY_ICONS: Record<string, LucideIcon> = {
  "Proteínas": Beef,
  "Carboidratos": Wheat,
  "Gorduras": Droplet,
  "Legumes": Carrot,
  "Frutas": Cherry,
  "Laticínios": Milk,
  "Bebidas": GlassWater,
  "Suplementos": Pill,
  "Refeição": UtensilsCrossed,
  "Outros": Cookie,
};

// RGB channels (sem rgb()) pra uso em rgba dinâmico.
const MACRO_COLORS = {
  protein: "212 245 106",  // sky-500 — proteína
  carbs:   "245 158 11",  // amber-500 — carboidrato (energia)
  fat:     "236 72 153",  // pink-500 — gordura
} as const;

/**
 * Cor RGB (channels) por categoria — paleta sóbria/editorial. Em vez de tons
 * saturados pop, usamos slates com hint de cor pra evitar poluição visual.
 * Cor real usada APENAS no avatar circular + accent lateral; resto da UI fica
 * em tons neutros de cinza.
 */
const CATEGORY_RGB: Record<string, string> = {
  "Proteínas": "203 113 113",     // muted brick
  "Carboidratos": "203 161 113",  // muted ochre
  "Gorduras": "186 130 162",      // muted mauve
  "Legumes": "120 158 124",       // muted sage
  "Frutas": "150 130 180",        // muted lavender
  "Laticínios": "120 156 184",    // muted slate-blue
  "Bebidas": "108 138 174",       // muted steel-blue
  "Suplementos": "150 170 110",   // muted moss
  "Refeição": "194 137 110",      // muted terracotta
  "Outros": "148 163 184",        // slate-400
};

/**
 * Hash determinístico (FNV-1a 32 bits) do nome da marca → hue HSL.
 * Mesma marca → mesma cor sempre, sem precisar de map manual.
 * Saturação/lightness restritivas pra ficar editorial (não rainbow).
 */
/** Highlight do termo buscado dentro de uma string. */
function HighlightedText({ text, query }: { text: string; query: string }) {
  const q = query.trim();
  if (!q) return <>{text}</>;
  const idx = text.toLowerCase().indexOf(q.toLowerCase());
  if (idx === -1) return <>{text}</>;
  return (
    <>
      {text.slice(0, idx)}
      <mark className="bg-brand-primary-soft-30 text-brand-primary rounded px-0.5">
        {text.slice(idx, idx + q.length)}
      </mark>
      {text.slice(idx + q.length)}
    </>
  );
}

/**
 * Computa labels das propriedades nutricionais que o item satisfaz.
 * Visual neutro/monocromático — diferenciação por label, não por cor.
 */
function propertyBadges(f: Food): string[] {
  const out: string[] = [];
  if (per100g(f, "protein_g") >= 15) out.push("Alta proteína");
  if (per100g(f, "fiber_g") >= 5) out.push("Alto fibra");
  if (per100g(f, "sodium_mg") <= 50 && per100g(f, "sodium_mg") >= 0) out.push("Baixo sódio");
  if (per100g(f, "calories") <= 100 && per100g(f, "calories") > 0) out.push("Baixa kcal");
  return out;
}

type FormState = Omit<Food, "id" | "created_at" | "updated_at" | "doctor_id"> & { id?: string };
type SourceFilter = "all" | "mine" | "public";
type SortKey = "name" | "kcal_desc" | "kcal_asc" | "protein_desc" | "usage_desc" | "recent";
type ViewMode = "table" | "cards";
type QuickFilter = "high_protein" | "low_cal" | "high_fiber" | "low_sodium";
type MacroFilters = {
  minProtein: number;
  maxFat: number;
  maxKcal: number;
};
type FoodBrowseFacets = {
  total: number;
  categoryCounts: Record<string, number>;
  uncategorized: number;
};

const MACRO_FILTER_DEFAULTS: MacroFilters = {
  minProtein: 0,
  maxFat: 80,
  maxKcal: 1200,
};

/** Normaliza valor pra base 100g do alimento (já que ref_weight_g varia). */
function per100g(food: Food, key: "protein_g" | "fat_g" | "carbs_g" | "fiber_g" | "sodium_mg" | "calories"): number {
  const ref = Number(food.ref_weight_g) || 100;
  const v = Number(food[key]) || 0;
  return (v / ref) * 100;
}

/** Targets baseados em referências usuais de rotulagem nutricional. */
const QUICK_FILTERS: Record<QuickFilter, { label: string; icon: LucideIcon; rgb: string; matches: (f: Food) => boolean }> = {
  high_protein: {
    label: "Alta proteína",
    icon: Beef,
    rgb: MACRO_COLORS.protein,
    matches: (f) => per100g(f, "protein_g") >= 15,
  },
  low_cal: {
    label: "Baixa caloria",
    icon: Flame,
    rgb: "132 204 22", // lime-500
    matches: (f) => per100g(f, "calories") <= 100 && per100g(f, "calories") > 0,
  },
  high_fiber: {
    label: "Alto fibra",
    icon: Wheat,
    rgb: "168 85 247", // purple-500
    matches: (f) => per100g(f, "fiber_g") >= 5,
  },
  low_sodium: {
    label: "Baixo sódio",
    icon: Droplet,
    rgb: "212 245 106", // blue-500
    matches: (f) => per100g(f, "sodium_mg") <= 50,
  },
};

function macroFiltersActiveCount(filters: MacroFilters): number {
  return Number(filters.minProtein > MACRO_FILTER_DEFAULTS.minProtein) +
    Number(filters.maxFat < MACRO_FILTER_DEFAULTS.maxFat) +
    Number(filters.maxKcal < MACRO_FILTER_DEFAULTS.maxKcal);
}

function matchesMacroFilters(food: Food, filters: MacroFilters): boolean {
  if (filters.minProtein > MACRO_FILTER_DEFAULTS.minProtein && Number(food.protein_g) < filters.minProtein) return false;
  if (filters.maxFat < MACRO_FILTER_DEFAULTS.maxFat && Number(food.fat_g) > filters.maxFat) return false;
  if (filters.maxKcal < MACRO_FILTER_DEFAULTS.maxKcal && Number(food.calories) > filters.maxKcal) return false;
  return true;
}

function emptyForm(): FormState {
  return { name: "", brand: null, category: null, unit: "g", ref_qty: 100, ref_weight_g: 100, protein_g: 0, fat_g: 0, carbs_g: 0, fiber_g: 0, sodium_mg: 0, calories: 0, is_public: false, required_tier: "free", image_url: null, image_urls: null, barcode: null, needs_review: false, audit_notes: null, nutriments_extra: null, recipe_ingredients: null };
}
function usageOf(name: string, u: Record<string, number>): number { return u[name.trim().toLowerCase()] ?? 0; }

export function FoodLibraryManager({
  doctorId,
  initialFoods,
  initialTotal,
  usageByName = {},
  doctorTier = "master",
  includeUnverified = false,
}: Props) {
  const router = useRouter();
  const [foods, setFoods] = useState(initialFoods);
  const [totalCount, setTotalCount] = useState(initialTotal);
  const [browseFacets, setBrowseFacets] = useState<FoodBrowseFacets | null>(null);
  const [isLoadingFoods, setIsLoadingFoods] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [foodFetchError, setFoodFetchError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [filterCat, setFilterCat] = useState<string>("");
  const [sortKey, setSortKey] = useState<SortKey>("name");
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>("all");
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [favorites, setFavorites] = useState<Set<string>>(new Set());
  const [activeQuickFilters, setActiveQuickFilters] = useState<Set<QuickFilter>>(new Set());
  const [macroFilters, setMacroFilters] = useState<MacroFilters>(MACRO_FILTER_DEFAULTS);
  const [viewMode, setViewMode] = useState<ViewMode>("cards");
  const [detailFood, setDetailFood] = useState<Food | null>(null);
  const [allBrandsOpen, setAllBrandsOpen] = useState(false);
  const [recipeOpen, setRecipeOpen] = useState(false);
  const [editingRecipe, setEditingRecipe] = useState<EditingRecipe | null>(null);
  const [compareMode, setCompareMode] = useState(false);
  const [compareIds, setCompareIds] = useState<Set<string>>(new Set());
  const [compareOpen, setCompareOpen] = useState(false);

  function toggleCompareItem(id: string) {
    setCompareIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else if (next.size < 3) next.add(id);
      return next;
    });
  }
  function clearCompare() {
    setCompareIds(new Set());
    setCompareMode(false);
  }
  const compareFoods = useMemo(
    () => foods.filter((f) => compareIds.has(f.id)),
    [foods, compareIds],
  );

  useEffect(() => {
    if (!compareMode || compareIds.size < 2 || compareOpen) return;
    const timer = window.setTimeout(() => setCompareOpen(true), 180);
    return () => window.clearTimeout(timer);
  }, [compareIds.size, compareMode, compareOpen]);

  const [editing, setEditing] = useState<FormState | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const [info, setInfo] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const didSkipInitialBrowse = useRef(false);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  const hasPro = hasAtLeastTier(doctorTier, "pro");

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      try {
        const raw = localStorage.getItem(FAVORITES_KEY);
        if (raw) {
          const arr = JSON.parse(raw);
          if (Array.isArray(arr)) setFavorites(new Set(arr));
        }
        const vm = localStorage.getItem(VIEW_MODE_KEY);
        if (vm === "table" || vm === "cards") setViewMode(vm);
      } catch {}
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    try { localStorage.setItem(VIEW_MODE_KEY, viewMode); } catch {}
  }, [viewMode]);

  const buildBrowseParams = useCallback((offset: number) => {
    const params = new URLSearchParams({
      offset: String(offset),
      limit: String(FOOD_PAGE_SIZE),
      source: sourceFilter,
      sort: sortKey,
    });
    const q = query.trim();
    if (q) params.set("q", q);
    if (filterCat) params.set("category", filterCat);
    if (includeUnverified) params.set("show_review", "true");
    if (activeQuickFilters.size > 0) {
      params.set("quick", Array.from(activeQuickFilters).sort().join(","));
    }
    if (macroFilters.minProtein > MACRO_FILTER_DEFAULTS.minProtein) params.set("min_protein", String(macroFilters.minProtein));
    if (macroFilters.maxFat < MACRO_FILTER_DEFAULTS.maxFat) params.set("max_fat", String(macroFilters.maxFat));
    if (macroFilters.maxKcal < MACRO_FILTER_DEFAULTS.maxKcal) params.set("max_kcal", String(macroFilters.maxKcal));
    if (onlyFavorites) {
      params.set("favorites", "true");
      params.set("favorite_ids", Array.from(favorites).join(","));
    }
    return params;
  }, [activeQuickFilters, favorites, filterCat, includeUnverified, macroFilters, onlyFavorites, query, sortKey, sourceFilter]);

  const browseFoods = useCallback(async (offset: number, mode: "replace" | "append", signal?: AbortSignal) => {
    if (mode === "replace") {
      setIsLoadingFoods(true);
      setFoodFetchError(null);
    } else {
      setIsLoadingMore(true);
    }
    try {
      const res = await fetch(`/api/food-library/browse?${buildBrowseParams(offset)}`, {
        signal,
        headers: { Accept: "application/json" },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const payload = await res.json() as { results?: Food[]; total?: number; facets?: FoodBrowseFacets };
      const next = payload.results ?? [];
      setTotalCount(payload.total ?? next.length);
      if (payload.facets) setBrowseFacets(payload.facets);
      setFoods((prev) => (mode === "append" ? [...prev, ...next] : next));
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      setFoodFetchError("Nao foi possivel carregar a biblioteca. Tente novamente.");
    } finally {
      if (!signal?.aborted) {
        setIsLoadingFoods(false);
        setIsLoadingMore(false);
      }
    }
  }, [buildBrowseParams]);

  const browseSignature = useMemo(() => JSON.stringify({
    query: query.trim(),
    filterCat,
    sortKey,
    sourceFilter,
    onlyFavorites,
    favorites: onlyFavorites ? Array.from(favorites).sort() : [],
    quick: Array.from(activeQuickFilters).sort(),
    macroFilters,
    includeUnverified,
  }), [query, filterCat, sortKey, sourceFilter, onlyFavorites, favorites, activeQuickFilters, macroFilters, includeUnverified]);

  function clearCatalogFilters() {
    setSourceFilter("all");
    setOnlyFavorites(false);
    setFilterCat("");
    setQuery("");
    setActiveQuickFilters(new Set());
    setMacroFilters(MACRO_FILTER_DEFAULTS);
  }

  useEffect(() => {
    if (!didSkipInitialBrowse.current) {
      didSkipInitialBrowse.current = true;
      return;
    }
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      void browseFoods(0, "replace", controller.signal);
    }, query.trim() ? 260 : 80);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [browseFoods, browseSignature, query]);

  function toggleQuickFilter(qf: QuickFilter) {
    setActiveQuickFilters((prev) => {
      const next = new Set(prev);
      if (next.has(qf)) next.delete(qf); else next.add(qf);
      return next;
    });
  }

  function toggleFavorite(id: string) {
    setFavorites((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      try { localStorage.setItem(FAVORITES_KEY, JSON.stringify(Array.from(next))); } catch {}
      return next;
    });
  }

  const stats = useMemo(() => {
    const totalKcal = foods.reduce((s, f) => s + Number(f.calories), 0);
    const avgKcal = foods.length > 0 ? Math.round(totalKcal / foods.length) : 0;
    return {
      total: totalCount,
      loadedCount: foods.length,
      avgKcal,
      mineCount: foods.filter((f) => f.doctor_id === doctorId).length,
      publicCount: foods.filter((f) => f.is_public).length,
      favCount: favorites.size,
    };
  }, [foods, doctorId, favorites, totalCount]);

  const totalUsage = useMemo(
    () => Object.values(usageByName).reduce((sum, count) => sum + count, 0),
    [usageByName],
  );

  // Marcas no escopo atual (filtros source/categoria), ordenadas por contagem desc.
  // topBrands = primeiras 10 (chips em destaque); allBrands = lista completa pro drawer.
  const allBrands = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const f of foods) {
      if (!f.brand) continue;
      if (sourceFilter === "mine" && f.doctor_id !== doctorId) continue;
      if (sourceFilter === "public" && !f.is_public) continue;
      if (filterCat && f.category !== filterCat) continue;
      counts[f.brand] = (counts[f.brand] ?? 0) + 1;
    }
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "pt-BR"))
      .map(([brand, count]) => ({ brand, count }));
  }, [foods, sourceFilter, doctorId, filterCat]);
  // Contagem por categoria considerando apenas filtros de fonte/favoritos (não filtra por filterCat — chips refletem o universo navegável).
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = Object.fromEntries(CATEGORIES.map((c) => [c, 0]));
    if (browseFacets) {
      for (const category of CATEGORIES) {
        counts[category] = browseFacets.categoryCounts[category] ?? 0;
      }
      return { counts, uncategorized: browseFacets.uncategorized ?? 0, total: browseFacets.total };
    }

    let uncategorized = 0;
    let total = 0;
    for (const f of foods) {
      if (onlyFavorites && !favorites.has(f.id)) continue;
      if (sourceFilter === "mine" && f.doctor_id !== doctorId) continue;
      if (sourceFilter === "public" && !f.is_public) continue;
      total++;
      if (f.category && counts[f.category] !== undefined) counts[f.category]++;
      else if (!f.category) uncategorized++;
    }
    return { counts, uncategorized, total: totalCount || total };
  }, [browseFacets, foods, sourceFilter, onlyFavorites, favorites, doctorId, totalCount]);

  const filtered = useMemo(() => {
    const q = query.toLowerCase().trim();
    const qfList = Array.from(activeQuickFilters);
    let result = foods.filter((f) => {
      if (filterCat && f.category !== filterCat) return false;
      if (onlyFavorites && !favorites.has(f.id)) return false;
      if (sourceFilter === "mine" && f.doctor_id !== doctorId) return false;
      if (sourceFilter === "public" && !f.is_public) return false;
      if (!matchesMacroFilters(f, macroFilters)) return false;
      // Quick filters: AND lógico — todos os ativos precisam bater.
      for (const qf of qfList) if (!QUICK_FILTERS[qf].matches(f)) return false;
      if (!q) return true;
      return (
        f.name.toLowerCase().includes(q) ||
        (f.brand ?? "").toLowerCase().includes(q) ||
        (f.category ?? "").toLowerCase().includes(q)
      );
    });
    if (sortKey === "name") result = [...result].sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
    else if (sortKey === "kcal_desc") result = [...result].sort((a, b) => Number(b.calories) - Number(a.calories));
    else if (sortKey === "kcal_asc") result = [...result].sort((a, b) => Number(a.calories) - Number(b.calories));
    else if (sortKey === "protein_desc") result = [...result].sort((a, b) => Number(b.protein_g) - Number(a.protein_g));
    else if (sortKey === "usage_desc") result = [...result].sort((a, b) => usageOf(b.name, usageByName) - usageOf(a.name, usageByName));
    else if (sortKey === "recent") result = [...result].sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime());
    return result;
  }, [foods, query, filterCat, onlyFavorites, favorites, sourceFilter, sortKey, usageByName, doctorId, activeQuickFilters, macroFilters]);

  const hasMoreFoods = foods.length < totalCount;

  useEffect(() => {
    if (!hasMoreFoods || isLoadingMore || isLoadingFoods || filtered.length === 0) return;
    const el = loadMoreRef.current;
    if (!el) return;
    const observer = new IntersectionObserver((entries) => {
      if (entries[0]?.isIntersecting) void browseFoods(foods.length, "append");
    }, { rootMargin: "900px 0px 900px 0px" });
    observer.observe(el);
    return () => observer.disconnect();
  }, [browseFoods, filtered.length, foods.length, hasMoreFoods, isLoadingFoods, isLoadingMore]);

  function autoCalories(p: number, f: number, c: number) { return Math.round(p * 4 + c * 4 + f * 9); }

  function onEditField<K extends keyof FormState>(k: K, v: FormState[K]) {
    if (!editing) return;
    const next = { ...editing, [k]: v };
    if (k === "protein_g" || k === "fat_g" || k === "carbs_g") {
      next.calories = autoCalories(Number(next.protein_g) || 0, Number(next.fat_g) || 0, Number(next.carbs_g) || 0);
    }
    setEditing(next);
  }

  async function save() {
    if (!editing || !editing.name.trim()) return;
    const supabase = createClient();
    setSaveError(null);
    startTransition(async () => {
      const payload = {
        name: editing.name,
        brand: editing.brand?.trim() ? editing.brand.trim() : null,
        category: editing.category, unit: editing.unit,
        ref_qty: Number(editing.ref_qty), ref_weight_g: Number(editing.ref_weight_g),
        protein_g: Number(editing.protein_g), fat_g: Number(editing.fat_g), carbs_g: Number(editing.carbs_g),
        fiber_g: Number(editing.fiber_g), sodium_mg: Number(editing.sodium_mg), calories: Number(editing.calories),
        is_public: editing.is_public,
      };
      if (editing.id) {
        const { data, error } = await supabase.from("food_library").update({ ...payload, updated_at: new Date().toISOString() }).eq("id", editing.id).select().single();
        if (error || !data) { setSaveError("Não foi possível salvar."); return; }
        setFoods((prev) => prev.map((f) => (f.id === data.id ? (data as Food) : f)));
      } else {
        const { data, error } = await supabase.from("food_library").insert({ ...payload, doctor_id: doctorId }).select().single();
        if (error || !data) { setSaveError("Não foi possível salvar."); return; }
        setFoods((prev) => [...prev, data as Food]);
        setTotalCount((count) => count + 1);
      }
      setEditing(null);
    });
  }

  async function remove(id: string) {
    if (!confirm("Remover este alimento da biblioteca?")) return;
    const supabase = createClient();
    const prev = foods;
    const prevTotal = totalCount;
    setSaveError(null);
    setFoods((x) => x.filter((f) => f.id !== id));
    setTotalCount((count) => Math.max(0, count - 1));
    const { error } = await supabase.from("food_library").delete().eq("id", id);
    if (error) setTotalCount(prevTotal);
    if (error) {
      setFoods(prev);
      setSaveError("Não foi possível remover.");
    } else {
      setFavorites((prevFavorites) => {
        const next = new Set(prevFavorites);
        next.delete(id);
        try { localStorage.setItem(FAVORITES_KEY, JSON.stringify(Array.from(next))); } catch {}
        return next;
      });
    }
  }

  return (
    <div className="space-y-5">
      {!hasPro && (
        <button
          type="button"
          onClick={() => setUpgradeOpen(true)}
          className="group w-full md:w-auto inline-flex items-center gap-2 text-[11px] bg-[#EAB308]/10 hover:bg-[#EAB308]/15 border border-[#EAB308]/30 hover:border-[#EAB308]/50 text-[#EAB308] rounded-full px-3 py-1.5 transition-colors"
        >
          <Lock size={11} />
          <span className="font-semibold">Plano Free</span>
          <span className="opacity-80 group-hover:opacity-100">— libere catálogo de marcas (Wickbold, Danone, Whey…)</span>
        </button>
      )}

      <div data-design="2.0" className="grid grid-cols-2 md:grid-cols-4 gap-3 items-start">
        <StatCard
          label="Total"
          value={stats.total}
          hint={`${stats.loadedCount} carregados agora`}
          rgb="var(--color-primary-rgb)"
          icon={Apple}
          onClick={clearCatalogFilters}
          active={sourceFilter === "all" && !onlyFavorites && !filterCat && !query && activeQuickFilters.size === 0 && macroFiltersActiveCount(macroFilters) === 0}
        />
        <StatCard
          label="kcal médio"
          value={stats.avgKcal}
          hint="por porção padrão"
          rgb="245 158 11"
          icon={Flame}
        />
        <StatCard
          label="Favoritos"
          value={stats.favCount}
          hint="salvos localmente"
          rgb="234 179 8"
          icon={Star}
          onClick={() => setOnlyFavorites((v) => !v)}
          active={onlyFavorites}
          muted={stats.favCount === 0 && !onlyFavorites}
        />
        <StatCard
          label="Usos em planos"
          value={totalUsage}
          hint="referências no total"
          rgb="212 245 106"
          icon={TrendingUp}
          onClick={() => setSortKey((k) => k === "usage_desc" ? "name" : "usage_desc")}
          active={sortKey === "usage_desc"}
        />
      </div>

      <div className="grid grid-cols-1 gap-5">
        <div className="space-y-3">
          <div className="bg-surface/95 backdrop-blur-md rounded-card border border-[var(--color-border)] p-3 space-y-2.5 sticky top-2 z-30 shadow-sm">
            {/* Row 1 — Search + ações primárias */}
            <div className="flex items-center gap-2">
              <div className="relative flex-1 min-w-0" data-tour-id="food-search">
                <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Buscar por alimento ou marca…"
                  className="w-full bg-background border border-[var(--color-border)] rounded-input pl-9 pr-8 py-2 text-sm text-text-primary outline-none focus:border-[var(--color-border-mid)]"
                />
                {query && (
                  <button onClick={() => setQuery("")} className="absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 flex items-center justify-center text-text-muted hover:text-text-primary" aria-label="Limpar">
                    <X size={12} />
                  </button>
                )}
              </div>
              <div className="flex items-center gap-1.5 flex-shrink-0">
                <ViewModeToggle mode={viewMode} onChange={setViewMode} />
                <button
                  data-tour-id="food-compare"
                  onClick={() => { setCompareMode((v) => !v); if (compareMode) setCompareIds(new Set()); }}
                  className={`inline-flex items-center gap-1.5 text-[11px] font-medium border rounded-input px-2.5 py-1.5 transition-colors ${
                    compareMode
                      ? "bg-brand-primary-soft-15 border-brand-primary-soft-40 text-brand-primary"
                      : "bg-background border-[var(--color-border)] text-text-muted hover:text-text-primary"
                  }`}
                  title={compareMode ? "Sair do modo comparar" : "Comparar 2 ou 3 alimentos lado a lado"}
                >
                  <ArrowLeftRight size={11} />
                  <span className="hidden sm:inline">Comparar</span>
                </button>
                <KebabMenu
                  items={[
                    { icon: ChefHat, label: "Nova receita", onClick: () => setRecipeOpen(true) },
                    { icon: FileSpreadsheet, label: "Importar CSV", onClick: () => hasPro ? setImportOpen(true) : setUpgradeOpen(true) },
                  ]}
                />
                <button
                  onClick={() => setEditing(emptyForm())}
                  className="inline-flex items-center gap-1.5 text-xs font-medium bg-brand-primary text-on-primary rounded-input px-3 py-1.5 active:scale-[0.98] transition-transform"
                >
                  <Plus size={12} />
                  <span className="hidden sm:inline">Novo</span>
                </button>
              </div>
            </div>

            {/* Row 2 — Filtros + Sort + Categorias scroll + Marcas link */}
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1.5 flex-shrink-0" data-tour-id="food-targets">
                <FilterPopover
                  sourceFilter={sourceFilter}
                  setSourceFilter={setSourceFilter}
                  onlyFavorites={onlyFavorites}
                  setOnlyFavorites={setOnlyFavorites}
                  activeQuickFilters={activeQuickFilters}
                  toggleQuickFilter={toggleQuickFilter}
                  clearQuickFilters={() => setActiveQuickFilters(new Set())}
                  macroFilters={macroFilters}
                  setMacroFilters={setMacroFilters}
                />
                <select
                  value={sortKey}
                  onChange={(e) => setSortKey(e.target.value as SortKey)}
                  className="bg-background border border-[var(--color-border)] rounded-input px-2 py-1.5 text-[11px] text-text-muted hover:text-text-primary outline-none cursor-pointer"
                  title="Ordenar por"
                >
                  <option value="name">Nome (A-Z)</option>
                  <option value="usage_desc">Mais usados</option>
                  <option value="kcal_desc">kcal ↓</option>
                  <option value="kcal_asc">kcal ↑</option>
                  <option value="protein_desc">Proteína ↓</option>
                  <option value="recent">Mais recentes</option>
                </select>
              </div>

              <div
                className="flex-1 min-w-0 flex gap-1.5 overflow-x-auto [scrollbar-width:thin]"
                data-tour-id="food-categories"
              >
                <CategoryChip label="Todas" count={categoryCounts.total} active={!filterCat} onClick={() => setFilterCat("")} />
                {CATEGORIES.map((c) => {
                  const n = categoryCounts.counts[c] ?? 0;
                  return (
                    <CategoryChip key={c} label={c} count={n} active={filterCat === c} muted={n === 0 && filterCat !== c} icon={CATEGORY_ICONS[c]} onClick={() => setFilterCat(filterCat === c ? "" : c)} />
                  );
                })}
              </div>

                <button
                  onClick={() => {
                    if (allBrands.length > 0) setAllBrandsOpen(true);
                  }}
                  data-tour-id="food-brands"
                  disabled={allBrands.length === 0}
                  className="flex-shrink-0 inline-flex items-center gap-1.5 text-[11px] font-medium rounded-full px-2.5 py-1 border bg-[var(--color-bg2)] border-[var(--color-border)] text-text-muted transition-colors hover:text-text-primary hover:border-[var(--color-border-mid)] disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:border-[var(--color-border)] disabled:hover:text-text-muted"
                  title={allBrands.length > 0 ? `Explorar ${allBrands.length} marcas` : "Nenhuma marca neste recorte"}
                >
                  <span className="text-[10px] uppercase tracking-wider opacity-70">Marcas</span>
                  <span className="tabular-nums">{allBrands.length}</span>
                  <span className="text-text-muted/60">›</span>
                </button>
            </div>
          </div>

          {editing && (
            <div className="bg-surface/95 rounded-card border border-[var(--color-border-mid)] p-5 shadow-[0_24px_80px_rgba(0,0,0,0.28)]">
              <div className="flex items-start justify-between gap-4 mb-4">
                <div>
                  <h3 className="text-base font-semibold text-text-primary">{editing.id ? "Editar alimento" : "Novo alimento"}</h3>
                  <p className="text-xs text-text-muted mt-1">Macros calculados automaticamente por P x 4 + C x 4 + L x 9.</p>
                </div>
                <button onClick={() => setEditing(null)} className="w-8 h-8 flex items-center justify-center rounded-full border border-[var(--color-border)] text-text-muted hover:text-text-primary hover:border-[var(--color-border-mid)] transition-colors" aria-label="Fechar"><X size={14} /></button>
              </div>
              <div className="grid gap-3 lg:grid-cols-[1.3fr_0.9fr_0.9fr]">
                <Field label="Nome"><input autoFocus value={editing.name} onChange={(e) => onEditField("name", e.target.value)} className="inp" placeholder="ex: Pão integral 12 grãos" /></Field>
                <Field label="Marca (opcional)">
                  {hasPro ? (
                    <input
                      value={editing.brand ?? ""}
                      onChange={(e) => onEditField("brand", e.target.value || null)}
                      className="inp"
                      placeholder="ex: Wickbold, Danone, Growth..."
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() => setUpgradeOpen(true)}
                      className="w-full inline-flex items-center justify-between gap-2 text-left bg-background border border-[var(--color-border)] rounded-input px-3 py-1.5 text-[13px] text-text-muted hover:border-[#EAB308]/40 hover:text-text-primary transition-colors"
                    >
                      <span className="truncate">Disponível no plano Pro</span>
                      <Lock size={11} className="text-[#EAB308] flex-shrink-0" />
                    </button>
                  )}
                </Field>
                <Field label="Categoria">
                  <select value={editing.category ?? ""} onChange={(e) => onEditField("category", e.target.value || null)} className="inp">
                    <option value="">-</option>{CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </Field>
                <div className="grid grid-cols-3 gap-2">
                  <Field label="Qtd"><input type="number" step="0.1" value={editing.ref_qty} onChange={(e) => onEditField("ref_qty", Number(e.target.value))} className="inp" /></Field>
                  <Field label="Unidade">
                    <select value={editing.unit} onChange={(e) => onEditField("unit", e.target.value)} className="inp">
                      {UNITS.map((u) => <option key={u} value={u}>{u}</option>)}
                    </select>
                  </Field>
                  <Field label="Peso g"><input type="number" step="0.1" value={editing.ref_weight_g} onChange={(e) => onEditField("ref_weight_g", Number(e.target.value))} className="inp" /></Field>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <Field label="Prot (g)"><input type="number" step="0.1" value={editing.protein_g} onChange={(e) => onEditField("protein_g", Number(e.target.value))} className="inp" /></Field>
                  <Field label="Lip (g)"><input type="number" step="0.1" value={editing.fat_g} onChange={(e) => onEditField("fat_g", Number(e.target.value))} className="inp" /></Field>
                  <Field label="Carb (g)"><input type="number" step="0.1" value={editing.carbs_g} onChange={(e) => onEditField("carbs_g", Number(e.target.value))} className="inp" /></Field>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <Field label="Fibra"><input type="number" step="0.1" value={editing.fiber_g ?? 0} onChange={(e) => onEditField("fiber_g", Number(e.target.value))} className="inp" /></Field>
                  <Field label="Sódio mg"><input type="number" step="0.1" value={editing.sodium_mg ?? 0} onChange={(e) => onEditField("sodium_mg", Number(e.target.value))} className="inp" /></Field>
                  <Field label="Kcal"><input type="number" step="0.1" value={editing.calories} onChange={(e) => onEditField("calories", Number(e.target.value))} className="inp" /></Field>
                </div>
              </div>
              <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-[11px] text-text-muted">Auto-calculado: <strong className="text-text-primary">{autoCalories(Number(editing.protein_g) || 0, Number(editing.fat_g) || 0, Number(editing.carbs_g) || 0)} kcal</strong></p>
                <div className="flex gap-2">
                  <button onClick={() => setEditing(null)} className="min-w-28 text-xs text-text-muted border border-[var(--color-border)] rounded-input py-2 px-4 hover:border-white/20">Cancelar</button>
                  <button onClick={save} disabled={isPending || !editing.name.trim()} className="min-w-32 text-xs font-medium bg-brand-primary text-on-primary rounded-input py-2 px-5 disabled:opacity-60 flex items-center justify-center gap-2">
                    {isPending ? <><Loader2 size={11} className="animate-spin" />Salvando...</> : "Salvar"}
                  </button>
                </div>
              </div>
            </div>
          )}

          {saveError && <p className="text-xs text-danger bg-danger/10 border border-danger/30 rounded-input px-3 py-2">{saveError}</p>}
          {info && <p className="text-xs text-brand-primary bg-brand-primary-soft-10 border border-brand-primary-soft-30 rounded-input px-3 py-2">{info}</p>}
          {foodFetchError && <p className="text-xs text-danger bg-danger/10 border border-danger/30 rounded-input px-3 py-2">{foodFetchError}</p>}
          {isLoadingFoods && (
            <div className="flex items-center gap-2 rounded-input border border-[var(--color-border)] bg-[var(--material-card)] px-3 py-2 text-xs text-text-muted">
              <Loader2 size={13} className="animate-spin text-brand-primary" />
              Atualizando biblioteca...
            </div>
          )}

          {filtered.length === 0 ? (
            <div className="bg-surface rounded-card border border-[var(--color-border)] p-10 text-center">
              <p className="text-sm text-text-muted">{totalCount === 0 ? "Nenhum resultado pros filtros atuais." : "Nenhum alimento carregado ainda."}</p>
            </div>
          ) : (
            (() => {
              const groupedView = !filterCat && !query.trim() && sortKey === "name";
              const renderRow = (f: Food) => {
                const isFav = favorites.has(f.id);
                const usage = usageOf(f.name, usageByName);
                const ownedByMe = f.doctor_id === doctorId;
                const isPro = f.required_tier === "pro" || f.required_tier === "master";
                const catRgb = CATEGORY_RGB[f.category ?? ""] ?? "148 163 184";
                const props = propertyBadges(f);
                const isRecipe = !!f.recipe_ingredients;
                const inCompare = compareIds.has(f.id);
                const canAddToCompare = compareIds.size < 3 || inCompare;
                return (
                  <div
                    key={f.id}
                    onClick={() => {
                      if (compareMode) {
                        if (canAddToCompare) toggleCompareItem(f.id);
                      } else {
                        setDetailFood(f);
                      }
                    }}
                    className={`group relative grid grid-cols-12 gap-2 items-center px-4 py-2.5 text-sm transition-colors border-l-2 cursor-pointer ${
                      inCompare
                        ? "bg-brand-primary-soft-10 border-l-brand-primary"
                        : `border-transparent hover:border-l-[var(--row-accent)] hover:bg-[var(--material-card)] ${compareMode && !canAddToCompare ? "opacity-40 cursor-not-allowed" : ""}`
                    }`}
                    style={{ ["--row-accent" as string]: `rgb(${catRgb})` }}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        if (compareMode) { if (canAddToCompare) toggleCompareItem(f.id); }
                        else setDetailFood(f);
                      }
                    }}
                  >
                    <div className="col-span-4 min-w-0 flex items-start gap-2">
                      {compareMode && (
                        <span
                          className={`mt-0.5 w-4 h-4 flex-shrink-0 rounded border flex items-center justify-center transition-colors ${
                            inCompare
                              ? "bg-brand-primary border-brand-primary text-on-primary"
                              : "border-[var(--color-border-mid)]"
                          }`}
                          aria-hidden
                        >
                          {inCompare && <Check size={11} strokeWidth={3} />}
                        </span>
                      )}
                      <FoodAvatar food={f} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <p className="text-text-primary font-medium truncate">
                            <HighlightedText text={f.name} query={query} />
                          </p>
                          {f.brand && <BrandChip brand={f.brand} query={query} />}
                          {isRecipe && (
                            <span title="Receita custom" className="inline-flex items-center gap-0.5 text-[9px] uppercase tracking-wider text-brand-primary bg-brand-primary-soft-10 border border-brand-primary-soft-30 rounded px-1 py-0.5 flex-shrink-0">
                              <ChefHat size={9} />Receita
                            </span>
                          )}
                          {isRecipe && f.is_public && (
                            <span title="Receita compartilhada com outros nutricionistas" className="inline-flex items-center gap-0.5 text-[9px] uppercase tracking-wider text-[#9cc84a] bg-[#9cc84a]/10 border border-[#9cc84a]/30 rounded px-1 py-0.5 flex-shrink-0">
                              <Globe size={9} />Compartilhada
                            </span>
                          )}
                          {f.is_public && !isPro && !isRecipe && <span title="Público"><Globe size={10} className="text-[#9cc84a] flex-shrink-0" /></span>}
                        </div>
                        <div className="flex items-center gap-1 flex-wrap mt-0.5">
                          <p className="text-[10px] text-text-muted">{f.category ?? "—"} · {formatPortionRef(f)}</p>
                          {props.slice(0, 2).map((p) => (
                            <span
                              key={p}
                              className="inline-flex items-center text-[9px] font-medium rounded px-1 py-0.5 bg-[var(--color-bg2)] border border-[var(--color-border)] text-text-muted"
                            >
                              {p}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                    <div className="col-span-2 px-1 min-w-0">
                      <MacroBar food={f} />
                    </div>
                    <div className="col-span-1 text-center">
                      {usage > 0 ? (
                        <span className="inline-flex items-center gap-0.5 text-[10px] text-brand-primary bg-brand-primary-soft-10 border border-brand-primary-soft-20 rounded-full px-1.5 py-0.5"><TrendingUp size={9} />{usage}</span>
                      ) : <span className="text-[10px] text-text-muted/40">—</span>}
                    </div>
                    <div className="col-span-1 text-right text-xs tabular-nums" style={{ color: `rgb(${MACRO_COLORS.protein})` }}>{Number(f.protein_g).toFixed(1)}</div>
                    <div className="col-span-1 text-right text-xs tabular-nums" style={{ color: `rgb(${MACRO_COLORS.fat})` }}>{Number(f.fat_g).toFixed(1)}</div>
                    <div className="col-span-1 text-right text-xs tabular-nums" style={{ color: `rgb(${MACRO_COLORS.carbs})` }}>{Number(f.carbs_g).toFixed(1)}</div>
                    <div className="col-span-1 text-right text-xs font-semibold text-text-primary tabular-nums">{Math.round(Number(f.calories))}</div>
                    <div className="col-span-1 flex items-center justify-end gap-0.5" onClick={(e) => e.stopPropagation()}>
                      <button onClick={() => toggleFavorite(f.id)} className={`w-6 h-6 flex items-center justify-center rounded transition-colors ${isFav ? "text-[#EAB308]" : "text-text-muted/40 hover:text-[#EAB308]"}`} title={isFav ? "Desfavoritar" : "Favoritar"}>
                        <Star size={12} fill={isFav ? "currentColor" : "none"} />
                      </button>
                      {ownedByMe && (
                        <>
                          <button onClick={() => setEditing({ ...f } as FormState)} className="w-6 h-6 flex items-center justify-center rounded text-text-muted/40 hover:text-brand-primary transition-colors" title="Editar"><Pencil size={11} /></button>
                          <button onClick={() => remove(f.id)} className="w-6 h-6 flex items-center justify-center rounded text-text-muted/40 hover:text-danger transition-colors" title="Remover"><Trash2 size={11} /></button>
                        </>
                      )}
                    </div>
                  </div>
                );
              };

              const renderCard = (f: Food) => {
                const isFav = favorites.has(f.id);
                const usage = usageOf(f.name, usageByName);
                const ownedByMe = f.doctor_id === doctorId;
                const isPro = f.required_tier === "pro" || f.required_tier === "master";
                const catRgb = CATEGORY_RGB[f.category ?? ""] ?? "148 163 184";
                const props = propertyBadges(f);
                const isRecipe = !!f.recipe_ingredients;
                const inCompare = compareIds.has(f.id);
                const canAddToCompare = compareIds.size < 3 || inCompare;
                return (
                  <div
                    key={f.id}
                    onClick={() => {
                      if (compareMode) {
                        if (canAddToCompare) toggleCompareItem(f.id);
                      } else {
                        setDetailFood(f);
                      }
                    }}
                    className={`group relative rounded-card border p-4 transition-all duration-300 overflow-hidden cursor-pointer backdrop-blur-md ${
                      inCompare
                        ? "border-brand-primary bg-brand-primary-soft-10 scale-[1.015] shadow-[0_0_38px_rgb(var(--color-primary-rgb)/0.16)]"
                        : `border-[var(--color-border)] bg-[var(--material-card)] hover:-translate-y-1 hover:border-[rgb(var(--color-primary-rgb)/0.28)] hover:bg-[rgb(var(--color-primary-rgb)/0.035)] hover:shadow-[0_20px_60px_rgba(0,0,0,0.42)] ${compareMode && !canAddToCompare ? "opacity-40 cursor-not-allowed" : ""}`
                    }`}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        if (compareMode) { if (canAddToCompare) toggleCompareItem(f.id); }
                        else setDetailFood(f);
                      }
                    }}
                  >
                    {compareMode && (
                      <span
                        className={`absolute top-2 left-2 z-20 w-5 h-5 rounded border flex items-center justify-center transition-colors ${
                          inCompare
                            ? "bg-brand-primary border-brand-primary text-on-primary"
                            : "bg-background border-[var(--color-border-mid)]"
                        }`}
                        aria-hidden
                      >
                        {inCompare && <Check size={12} strokeWidth={3} />}
                      </span>
                    )}
                    {/* Faixa colorida superior por categoria */}
                    <div
                      className="absolute top-0 left-0 right-0 h-1 z-10"
                      style={{ background: `linear-gradient(90deg, rgb(${catRgb}), rgb(${catRgb} / 0.3))` }}
                      aria-hidden
                    />
                    {/* Hero image quando há foto real (Open Food Facts), senão ícone categórico no mesmo palco. */}
                    <FoodHero food={f} catRgb={catRgb} />
                    <div className="flex items-start justify-end mb-2">
                      <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                        <button onClick={() => toggleFavorite(f.id)} className={`w-7 h-7 flex items-center justify-center rounded transition-colors ${isFav ? "text-[#EAB308]" : "text-text-muted/60 hover:text-[#EAB308]"}`} title={isFav ? "Desfavoritar" : "Favoritar"}>
                          <Star size={13} fill={isFav ? "currentColor" : "none"} />
                        </button>
                        {ownedByMe && (
                          <>
                            <button onClick={() => setEditing({ ...f } as FormState)} className="w-7 h-7 flex items-center justify-center rounded text-text-muted/60 hover:text-brand-primary transition-colors" title="Editar"><Pencil size={12} /></button>
                            <button onClick={() => remove(f.id)} className="w-7 h-7 flex items-center justify-center rounded text-text-muted/60 hover:text-danger transition-colors" title="Remover"><Trash2 size={12} /></button>
                          </>
                        )}
                      </div>
                    </div>
                    <p className="text-sm font-semibold text-text-primary leading-tight mb-1 line-clamp-2">
                      <HighlightedText text={f.name} query={query} />
                    </p>
                    <div className="flex items-center gap-1.5 mb-2 flex-wrap">
                      {f.brand && <BrandChip brand={f.brand} query={query} />}
                      {isRecipe && (
                        <span title="Receita custom" className="inline-flex items-center gap-0.5 text-[9px] uppercase tracking-wider text-brand-primary bg-brand-primary-soft-10 border border-brand-primary-soft-30 rounded px-1 py-0.5">
                          <ChefHat size={9} />Receita
                        </span>
                      )}
                      {isRecipe && f.is_public && (
                        <span title="Receita compartilhada" className="inline-flex items-center gap-0.5 text-[9px] uppercase tracking-wider text-[#9cc84a] bg-[#9cc84a]/10 border border-[#9cc84a]/30 rounded px-1 py-0.5">
                          <Globe size={9} />Compartilhada
                        </span>
                      )}
                      {f.is_public && !isPro && !isRecipe && <Globe size={10} className="text-[#9cc84a]" />}
                    </div>
                    <p className="text-[10px] text-text-muted mb-2">
                      {f.category ?? "—"} · {formatPortionRef(f)}
                    </p>
                    {props.length > 0 && (
                      <div className="flex flex-wrap gap-1 mb-3">
                        {props.map((p) => (
                          <span
                            key={p}
                            className="inline-flex items-center text-[9px] font-medium rounded-full px-1.5 py-0.5 bg-[var(--color-bg2)] border border-[var(--color-border)] text-text-muted"
                          >
                            {p}
                          </span>
                        ))}
                      </div>
                    )}
                    <div className="space-y-2">
                      <MacroBar food={f} />
                      <div className="flex items-center justify-between text-[10px] text-text-muted/70 tabular-nums">
                        <span>Distribuição P/L/C</span>
                        <span className="font-semibold text-text-primary">{Math.round(Number(f.calories))} kcal</span>
                      </div>
                      {usage > 0 && (
                        <div className="flex items-center gap-1 text-[10px] text-brand-primary pt-1 border-t border-[var(--color-hairline)]">
                          <TrendingUp size={10} />
                          <span>Usado em {usage} plano{usage === 1 ? "" : "s"}</span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              };

              if (viewMode === "cards") {
                return filtered.length > 60 ? (
                  <VirtualizedCardGrid items={filtered} renderCard={renderCard} />
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
                    {filtered.map(renderCard)}
                  </div>
                );
              }

              return (
                <div className="bg-surface rounded-card border border-[var(--color-border)] overflow-clip">
                  <div className="grid grid-cols-12 gap-2 px-4 py-2 text-[10px] uppercase tracking-widest text-text-muted bg-surface border-b border-[var(--color-border)]">
                    <div className="col-span-4">Alimento</div>
                    <div className="col-span-2 text-center">Macro</div>
                    <div className="col-span-1 text-center">Uso</div>
                    <div className="col-span-1 text-right" style={{ color: `rgb(${MACRO_COLORS.protein})` }}>P</div>
                    <div className="col-span-1 text-right" style={{ color: `rgb(${MACRO_COLORS.fat})` }}>L</div>
                    <div className="col-span-1 text-right" style={{ color: `rgb(${MACRO_COLORS.carbs})` }}>C</div>
                    <div className="col-span-1 text-right">kcal</div>
                    <div className="col-span-1"></div>
                  </div>
                  {groupedView ? (
                    <div>
                      {CATEGORIES.map((cat) => {
                        const items = filtered.filter((f) => f.category === cat);
                        if (items.length === 0) return null;
                        const Icon = CATEGORY_ICONS[cat] ?? MoreHorizontal;
                        return (
                          <section key={cat}>
                            <header className="px-4 py-1.5 bg-[var(--material-card)]/50 border-y border-[var(--color-border)] flex items-center justify-between">
                              <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-widest text-text-primary">
                                <Icon size={11} className="text-brand-primary" strokeWidth={2} />
                                {cat}
                              </span>
                              <span className="text-[10px] text-text-muted">{items.length}</span>
                            </header>
                            <div className="divide-y divide-[var(--color-hairline)]">{items.map(renderRow)}</div>
                          </section>
                        );
                      })}
                      {(() => {
                        const uncategorized = filtered.filter((f) => !f.category);
                        if (uncategorized.length === 0) return null;
                        return (
                          <section>
                            <header className="px-4 py-1.5 bg-[var(--material-card)]/50 border-y border-[var(--color-border)] flex items-center justify-between">
                              <span className="text-[10px] font-semibold uppercase tracking-widest text-text-muted">Sem categoria</span>
                              <span className="text-[10px] text-text-muted">{uncategorized.length}</span>
                            </header>
                            <div className="divide-y divide-[var(--color-hairline)]">{uncategorized.map(renderRow)}</div>
                          </section>
                        );
                      })()}
                    </div>
                  ) : filtered.length > 100 ? (
                    <VirtualizedRowList items={filtered} renderRow={renderRow} />
                  ) : (
                    <div className="divide-y divide-[var(--color-hairline)]">{filtered.map(renderRow)}</div>
                  )}
                </div>
              );
            })()
          )}
          {hasMoreFoods && filtered.length > 0 && (
            <div ref={loadMoreRef} className="rounded-card border border-[var(--color-border)] bg-[var(--material-card)] px-4 py-4">
              {isLoadingMore ? (
                <FoodLoadSkeleton viewMode={viewMode} />
              ) : (
                <div className="flex items-center justify-center gap-2 text-xs text-text-muted">
                  <Loader2 size={13} className="text-brand-primary" />
                  {foods.length.toLocaleString("pt-BR")} de {totalCount.toLocaleString("pt-BR")} alimentos. Role para carregar mais.
                </div>
              )}
            </div>
          )}
        </div>

      </div>

      <FoodCsvImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        doctorId={doctorId}
        onImported={(count) => {
          setInfo(`${count} alimento${count === 1 ? "" : "s"} importado${count === 1 ? "" : "s"}.`);
          router.refresh();
          setTimeout(() => setInfo(null), 3000);
        }}
      />

      <UpgradeProBrandModal open={upgradeOpen} onClose={() => setUpgradeOpen(false)} />

      <FoodDetailModal
        food={detailFood}
        onClose={() => setDetailFood(null)}
        doctorId={doctorId}
        onEditRecipe={(food) => {
          // Hidrata os ingredientes a partir do recipe_ingredients (jsonb stored)
          const raw = food.recipe_ingredients;
          if (!Array.isArray(raw)) return;
          const ingredients = (raw as Array<{ food_id?: string; name?: string; qty_g?: number }>)
            .filter((i) => i.food_id && i.name && typeof i.qty_g === "number")
            .map((i) => ({ food_id: i.food_id!, name: i.name!, qty_g: Number(i.qty_g) }));
          setEditingRecipe({
            id: food.id,
            name: food.name,
            category: food.category,
            imageUrl: food.image_url,
            isPublic: food.is_public,
            ingredients,
          });
          setDetailFood(null);
          setRecipeOpen(true);
        }}
      />

      <AllBrandsDrawer
        open={allBrandsOpen}
        brands={allBrands}
        onClose={() => setAllBrandsOpen(false)}
      />

      <RecipeBuilderModal
        open={recipeOpen}
        onClose={() => { setRecipeOpen(false); setEditingRecipe(null); }}
        foods={foods}
        editing={editingRecipe}
        onSaved={() => router.refresh()}
      />

      {/* Floating action bar — modo comparar */}
      {compareMode && compareIds.size > 0 && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 flex items-center gap-2 bg-surface border border-[var(--color-border-mid)] rounded-full shadow-xl px-2 py-1.5 backdrop-blur" data-design="2.0">
          <span className="text-xs text-text-muted px-2">
            <strong className="text-text-primary">{compareIds.size}</strong> selecionado{compareIds.size === 1 ? "" : "s"}
            <span className="text-text-muted/50"> / 3</span>
          </span>
          <button
            type="button"
            onClick={() => setCompareIds(new Set())}
            className="text-[11px] text-text-muted hover:text-text-primary px-2 py-1.5 transition-colors"
          >
            Limpar
          </button>
          <button
            type="button"
            onClick={() => setCompareOpen(true)}
            disabled={compareIds.size < 2}
            className="inline-flex items-center gap-1.5 text-xs font-medium bg-brand-primary text-on-primary rounded-full px-4 py-1.5 disabled:opacity-50 disabled:cursor-not-allowed active:scale-95 transition-transform"
          >
            <ArrowLeftRight size={12} />
            Comparar →
          </button>
          <button
            type="button"
            onClick={clearCompare}
            className="w-7 h-7 flex items-center justify-center rounded-full text-text-muted hover:text-text-primary transition-colors"
            title="Sair do modo comparar"
          >
            <X size={13} />
          </button>
        </div>
      )}

      {compareOpen && (
        <FoodCompareModal
          foods={compareFoods}
          onClose={() => setCompareOpen(false)}
          onRemove={(id) => {
            const next = new Set(compareIds);
            next.delete(id);
            if (next.size < 2) {
              setCompareOpen(false);
            }
            setCompareIds(next);
          }}
        />
      )}

      {/* Tour onboarding — roda automaticamente na 1ª visita.
       *  Persiste flag em localStorage; após dismiss, não reabre. */}
      <FoodLibraryTour steps={TOUR_STEPS} />
    </div>
  );
}

/**
 * Popover consolidado com Source + Favoritos + Targets nutricionais.
 * Substituiu 3 rows separadas no toolbar — agora é um único botão "Filtros (N)"
 * com badge de count de filtros ativos. Click out fecha.
 */
function FilterPopover({
  sourceFilter, setSourceFilter,
  onlyFavorites, setOnlyFavorites,
  activeQuickFilters, toggleQuickFilter, clearQuickFilters,
  macroFilters, setMacroFilters,
}: {
  sourceFilter: SourceFilter;
  setSourceFilter: (s: SourceFilter) => void;
  onlyFavorites: boolean;
  setOnlyFavorites: (v: boolean | ((p: boolean) => boolean)) => void;
  activeQuickFilters: Set<QuickFilter>;
  toggleQuickFilter: (q: QuickFilter) => void;
  clearQuickFilters: () => void;
  macroFilters: MacroFilters;
  setMacroFilters: Dispatch<SetStateAction<MacroFilters>>;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    function onDocClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) { if (e.key === "Escape") setOpen(false); }
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const activeCount =
    (sourceFilter !== "all" ? 1 : 0) +
    (onlyFavorites ? 1 : 0) +
    activeQuickFilters.size +
    macroFiltersActiveCount(macroFilters);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className={`inline-flex items-center gap-1.5 text-[11px] font-medium border rounded-input px-2.5 py-1.5 transition-colors ${
          activeCount > 0
            ? "bg-brand-primary-soft-15 border-brand-primary-soft-40 text-brand-primary"
            : "bg-background border-[var(--color-border)] text-text-muted hover:text-text-primary"
        }`}
        title="Filtros avançados"
      >
        <Filter size={11} />
        <span>Filtros</span>
        {activeCount > 0 && (
          <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-brand-primary text-on-primary text-[9px] font-bold tabular-nums">
            {activeCount}
          </span>
        )}
      </button>

      {open && (
        <div
          className="absolute left-0 top-full mt-1.5 z-40 w-72 bg-surface border border-[var(--color-border-mid)] rounded-card shadow-2xl p-4 space-y-4"
          style={{ background: "var(--color-bg2)" }}
        >
          {/* Origem */}
          <div>
            <p className="text-[10px] uppercase tracking-widest text-text-muted/70 mb-1.5">Origem</p>
            <div className="inline-flex bg-background border border-[var(--color-border)] rounded-input p-0.5 w-full">
              {[{ id: "all", label: "Todos" }, { id: "mine", label: "Meus" }, { id: "public", label: "Público" }].map((s) => (
                <button
                  key={s.id}
                  onClick={() => setSourceFilter(s.id as SourceFilter)}
                  className={`flex-1 px-2.5 py-1 text-[11px] font-medium rounded-[calc(var(--radius-input)-2px)] transition-colors ${
                    sourceFilter === s.id ? "bg-[var(--material-active)] text-text-primary" : "text-text-muted hover:text-text-primary"
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          {/* Favoritos */}
          <label className="flex items-center gap-2.5 cursor-pointer">
            <span
              className={`w-4 h-4 rounded border flex items-center justify-center transition-colors ${
                onlyFavorites ? "bg-[#EAB308] border-[#EAB308] text-[#1a1a1f]" : "border-[var(--color-border-mid)]"
              }`}
              aria-hidden
            >
              {onlyFavorites && <Check size={11} strokeWidth={3} />}
            </span>
            <input
              type="checkbox"
              checked={onlyFavorites}
              onChange={(e) => setOnlyFavorites(e.target.checked)}
              className="sr-only"
            />
            <span className="text-xs text-text-primary inline-flex items-center gap-1.5">
              <Star size={11} className="text-[#EAB308]" fill={onlyFavorites ? "currentColor" : "none"} />
              Apenas favoritos
            </span>
          </label>

          {/* Targets nutricionais */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <p className="text-[10px] uppercase tracking-widest text-text-muted/70 inline-flex items-center gap-1">
                <Sparkles size={10} />Targets nutricionais
              </p>
              {activeQuickFilters.size > 0 && (
                <button onClick={clearQuickFilters} className="text-[10px] text-text-muted hover:text-text-primary">
                  limpar
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(QUICK_FILTERS) as QuickFilter[]).map((qf) => (
                <QuickFilterChip
                  key={qf}
                  active={activeQuickFilters.has(qf)}
                  spec={QUICK_FILTERS[qf]}
                  onClick={() => toggleQuickFilter(qf)}
                />
              ))}
            </div>
          </div>

          <div className="rounded-input border border-[var(--color-border)] bg-background/55 p-3 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-[10px] uppercase tracking-widest text-text-muted/70">Macro slider</p>
              {macroFiltersActiveCount(macroFilters) > 0 && (
                <button
                  type="button"
                  onClick={() => setMacroFilters(MACRO_FILTER_DEFAULTS)}
                  className="text-[10px] text-text-muted hover:text-text-primary"
                >
                  resetar
                </button>
              )}
            </div>
            <MacroSlider
              label="Proteína mínima"
              value={macroFilters.minProtein}
              min={0}
              max={60}
              step={1}
              suffix="g/porção"
              rgb={MACRO_COLORS.protein}
              onChange={(value) => setMacroFilters((prev) => ({ ...prev, minProtein: value }))}
            />
            <MacroSlider
              label="Gordura máxima"
              value={macroFilters.maxFat}
              min={0}
              max={MACRO_FILTER_DEFAULTS.maxFat}
              step={1}
              suffix="g/porção"
              rgb={MACRO_COLORS.fat}
              onChange={(value) => setMacroFilters((prev) => ({ ...prev, maxFat: value }))}
            />
            <MacroSlider
              label="Kcal máxima"
              value={macroFilters.maxKcal}
              min={50}
              max={MACRO_FILTER_DEFAULTS.maxKcal}
              step={25}
              suffix="kcal/porção"
              rgb={MACRO_COLORS.carbs}
              onChange={(value) => setMacroFilters((prev) => ({ ...prev, maxKcal: value }))}
            />
          </div>

          {activeCount > 0 && (
            <button
              onClick={() => {
                setSourceFilter("all");
                setOnlyFavorites(false);
                clearQuickFilters();
                setMacroFilters(MACRO_FILTER_DEFAULTS);
              }}
              className="w-full text-[11px] text-text-muted hover:text-text-primary border-t border-[var(--color-hairline)] pt-3"
            >
              Limpar todos ({activeCount})
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * Kebab menu compacto pra ações secundárias (Importar CSV, Nova receita).
 * Mantém ações disponíveis sem ocupar espaço no toolbar primário.
 */
function KebabMenu({ items }: { items: Array<{ icon: LucideIcon; label: string; onClick: () => void }> }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    function onDocClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) { if (e.key === "Escape") setOpen(false); }
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-8 h-8 flex items-center justify-center rounded-input bg-background border border-[var(--color-border)] text-text-muted hover:text-text-primary transition-colors"
        title="Mais ações"
        aria-label="Mais ações"
      >
        <MoreVertical size={13} />
      </button>
      {open && (
        <div
          className="absolute right-0 top-full mt-1.5 z-40 w-44 bg-surface border border-[var(--color-border-mid)] rounded-card shadow-xl py-1 overflow-hidden"
          style={{ background: "var(--color-bg2)" }}
        >
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.label}
                onClick={() => { item.onClick(); setOpen(false); }}
                className="w-full text-left text-xs text-text-primary px-3 py-2 hover:bg-[var(--material-card)] transition-colors flex items-center gap-2"
              >
                <Icon size={12} className="text-text-muted" />
                {item.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

/**
 * Virtualiza a lista plana de alimentos (não-agrupada). Usa useWindowVirtualizer
 * porque a página inteira rola — não temos um scroll container interno. Só
 * renderiza ~30 rows visíveis + buffer, mesmo com 3.500+ itens. Mantém scroll
 * suave em hardware modesto.
 */
function useWindowOffset(ref: RefObject<HTMLElement | null>) {
  const [offset, setOffset] = useState(0);

  useEffect(() => {
    if (!ref.current) return;
    const update = () => {
      if (ref.current) setOffset(ref.current.getBoundingClientRect().top + window.scrollY);
    };
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [ref]);

  return offset;
}

function useResponsiveFoodColumns(ref: RefObject<HTMLElement | null>) {
  const [columns, setColumns] = useState(1);

  useEffect(() => {
    const update = () => {
      const width = ref.current?.clientWidth ?? window.innerWidth;
      setColumns(width >= 900 ? 3 : width >= 560 ? 2 : 1);
    };
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [ref]);

  return columns;
}

function VirtualizedCardGrid({
  items,
  renderCard,
}: {
  items: Food[];
  renderCard: (f: Food) => React.ReactNode;
}) {
  const parentRef = useRef<HTMLDivElement>(null);
  const parentOffset = useWindowOffset(parentRef);
  const columns = useResponsiveFoodColumns(parentRef);
  const rowCount = Math.ceil(items.length / columns);
  const gridClass = columns === 3 ? "grid-cols-3" : columns === 2 ? "grid-cols-2" : "grid-cols-1";

  const virtualizer = useWindowVirtualizer({
    count: rowCount,
    estimateSize: () => 330,
    overscan: 4,
    scrollMargin: parentOffset,
  });

  return (
    <div ref={parentRef} className="relative" style={{ height: virtualizer.getTotalSize() }}>
      {virtualizer.getVirtualItems().map((vi) => {
        const start = vi.index * columns;
        const rowItems = items.slice(start, start + columns);
        return (
          <div
            key={vi.key}
            data-index={vi.index}
            ref={virtualizer.measureElement}
            className={`absolute left-0 right-0 grid ${gridClass} gap-3 pb-3`}
            style={{ transform: `translateY(${vi.start - virtualizer.options.scrollMargin}px)` }}
          >
            {rowItems.map(renderCard)}
          </div>
        );
      })}
    </div>
  );
}
function VirtualizedRowList({
  items,
  renderRow,
}: {
  items: Food[];
  renderRow: (f: Food) => React.ReactNode;
}) {
  const parentRef = useRef<HTMLDivElement>(null);
  const parentOffset = useWindowOffset(parentRef);

  const virtualizer = useWindowVirtualizer({
    count: items.length,
    estimateSize: () => 68,
    overscan: 8,
    scrollMargin: parentOffset,
  });

  return (
    <div ref={parentRef} className="relative" style={{ height: virtualizer.getTotalSize() }}>
      {virtualizer.getVirtualItems().map((vi) => (
        <div
          key={vi.key}
          data-index={vi.index}
          ref={virtualizer.measureElement}
          className="absolute left-0 right-0 border-b border-[var(--color-hairline)] last:border-b-0"
          style={{ transform: `translateY(${vi.start - virtualizer.options.scrollMargin}px)` }}
        >
          {renderRow(items[vi.index])}
        </div>
      ))}
    </div>
  );
}

function StatCard({
  label, value, hint, rgb, icon: Icon, onClick, active, muted,
}: {
  label: string;
  value: number | string;
  hint?: string;
  rgb: string;
  icon?: LucideIcon;
  onClick?: () => void;
  active?: boolean;
  muted?: boolean;
}) {
  const interactive = !!onClick;
  const baseClasses = `group block w-full text-left rounded-card border p-4 md:p-5 transition-all duration-300 relative overflow-hidden ${
    active
      ? "border-[rgb(var(--color-primary-rgb)/0.5)] ring-1 ring-[rgb(var(--color-primary-rgb)/0.25)]"
      : "border-[var(--color-border)]"
  } ${muted ? "opacity-35 hover:opacity-70" : ""} ${interactive ? "hover:-translate-y-1 hover:border-[rgb(var(--color-primary-rgb)/0.32)] hover:shadow-[0_20px_55px_rgba(0,0,0,0.38)] active:scale-[0.99]" : ""}`;

  const inner = (
    <>
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{
          background: `radial-gradient(75% 90% at 15% 12%, rgb(${rgb} / 0.18), transparent 58%)`,
        }}
      />
      <span
        aria-hidden
        className="pointer-events-none absolute -right-10 -top-10 h-24 w-24 rounded-full opacity-0 blur-2xl transition-all duration-500 group-hover:opacity-80 group-hover:scale-125"
        style={{ background: `rgb(${rgb} / 0.18)` }}
      />
      <div className="flex items-start justify-between">
        {Icon && (
          <ApexyIconBadge
            icon={Icon}
            rgb={rgb}
            tone={apexyIconToneFromRgb(rgb)}
            size="md"
            active={active}
            className={interactive ? "group-hover:scale-110 group-hover:-rotate-3" : undefined}
          />
        )}
        {interactive && (
          <span
            className="text-[9px] uppercase tracking-widest text-text-muted/50 group-hover:text-text-muted transition-colors"
            aria-hidden
          >
            {active ? "ativo" : "filtrar"}
          </span>
        )}
      </div>

      <p
        className="relative text-2xl md:text-3xl font-syne font-bold text-text-primary mt-3 tabular-nums"
        style={{ letterSpacing: "-0.02em" }}
      >
        {typeof value === "number" ? <CountUp value={value} /> : value}
      </p>
      <p className="relative text-xs text-text-muted mt-1">{label}</p>
      {hint && <p className="relative text-[10px] text-text-muted/70 mt-1">{hint}</p>}
    </>
  );

  if (interactive) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-pressed={active}
        className={baseClasses}
        style={{ background: "var(--color-bg2)" }}
      >
        {inner}
      </button>
    );
  }

  return (
    <div className={baseClasses} style={{ background: "var(--color-bg2)" }}>
      {inner}
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block"><span className="text-[10px] uppercase tracking-widest text-text-muted block mb-1">{label}</span>{children}</label>;
}

/**
 * Avatar circular do alimento — quando há `image_url` (Open Food Facts),
 * renderiza foto real do produto com fallback elegante para o ícone categórico
 * caso a img falhe a carregar. Sem image_url → ícone categórico direto.
 */
function FoodAvatar({ food, size = "md" }: { food: Food; size?: "md" | "lg" }) {
  const cat = food.category ?? "Outros";
  const rgb = CATEGORY_RGB[cat] ?? "148 163 184";
  const Icon = CATEGORY_ICONS[cat] ?? MoreHorizontal;
  const dim = size === "lg" ? "w-10 h-10" : "w-7 h-7";
  const iconSize = size === "lg" ? 18 : 13;
  const [imgErrored, setImgErrored] = useState(false);
  const showImage = !!food.image_url && !imgErrored;

  return (
    <div
      className={`${dim} rounded-full flex items-center justify-center flex-shrink-0 overflow-hidden`}
      style={{
        background: showImage
          ? "var(--color-bg2)"
          : `linear-gradient(135deg, rgb(${rgb} / 0.22), rgb(${rgb} / 0.08))`,
        border: `1px solid rgb(${rgb} / 0.32)`,
      }}
      title={food.name}
      aria-hidden
    >
      {showImage ? (

        <img
          src={food.image_url!}
          alt=""
          loading="lazy"
          decoding="async"
          onError={() => setImgErrored(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <Icon size={iconSize} strokeWidth={1.85} style={{ color: `rgb(${rgb})` }} />
      )}
    </div>
  );
}

/**
 * Hero image full-width pro modo Cards — usa image_url do Open Food Facts
 * com background acentuado pela cor da categoria. Em caso de erro, troca pra
 * gradient + ícone categórico (não fica buraco visual).
 */
function FoodHero({ food, catRgb }: { food: Food; catRgb: string }) {
  const [errored, setErrored] = useState(false);
  const Icon = CATEGORY_ICONS[food.category ?? ""] ?? MoreHorizontal;
  return (
    <div
      className="-mt-1 -mx-1 mb-3 h-36 rounded-card overflow-hidden flex items-center justify-center relative isolate"
      style={{
        background: `radial-gradient(90% 90% at 50% 35%, rgb(${catRgb} / 0.22), rgb(${catRgb} / 0.06) 48%, rgba(0,0,0,0.52) 100%)`,
        border: `1px solid rgb(${catRgb} / 0.24)`,
      }}
    >
      <div
        className="absolute inset-0 opacity-70"
        style={{
          background: "linear-gradient(180deg, rgba(255,255,255,0.06), transparent 42%, rgba(0,0,0,0.34))",
        }}
        aria-hidden
      />
      <div
        className="absolute h-28 w-28 rounded-full blur-2xl opacity-45 transition-transform duration-500 group-hover:scale-125"
        style={{ background: `rgb(${catRgb} / 0.32)` }}
        aria-hidden
      />
      {!errored && food.image_url ? (
        <div
          className="relative h-28 w-28 rounded-full border bg-black/45 backdrop-blur-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_18px_45px_rgba(0,0,0,0.45)] flex items-center justify-center overflow-hidden transition-all duration-500 group-hover:scale-105 group-hover:-translate-y-1"
          style={{ borderColor: `rgb(${catRgb} / 0.3)` }}
        >
          <span
            aria-hidden
            className="absolute inset-0"
            style={{
              background: `radial-gradient(circle at 50% 44%, rgb(${catRgb} / 0.18), rgba(0,0,0,0.14) 64%, rgba(0,0,0,0.42))`,
            }}
          />
          <img
            src={food.image_url}
            alt={food.name}
            loading="lazy"
            decoding="async"
            onError={() => setErrored(true)}
            className="relative max-h-[86%] max-w-[86%] object-contain drop-shadow-[0_16px_24px_rgba(0,0,0,0.55)]"
            style={{
              WebkitMaskImage: "radial-gradient(circle at center, #000 62%, rgba(0,0,0,0.82) 76%, transparent 100%)",
              maskImage: "radial-gradient(circle at center, #000 62%, rgba(0,0,0,0.82) 76%, transparent 100%)",
            }}
          />
        </div>
      ) : (
        <div
          className="relative h-24 w-24 rounded-full border bg-black/35 backdrop-blur-xl flex items-center justify-center"
          style={{ borderColor: `rgb(${catRgb} / 0.28)` }}
        >
          <Icon size={42} strokeWidth={1.5} style={{ color: `rgb(${catRgb} / 0.68)` }} />
        </div>
      )}
    </div>
  );
}

/**
 * Logo da marca. Estratégia em camadas:
 *   1. Logo HD local em public/brand-logos/{slug}.svg (curado manualmente)
 *   2. Google Favicon API (fallback automático via map de domínios)
 *   3. null → chip de letra colorida cobre (último fallback)
 * Lazy-load + onError pra cair no próximo nível.
 */
function BrandLogo({ brand, size = 14 }: { brand: string; size?: number }) {
  const localUrl = brandLocalLogoUrl(brand);
  const faviconUrl = brandFaviconUrl(brand, 64);
  const [localErrored, setLocalErrored] = useState(false);
  const [faviconErrored, setFaviconErrored] = useState(false);

  const useLocal = localUrl && !localErrored;
  const useFavicon = !useLocal && faviconUrl && !faviconErrored;
  const url = useLocal ? localUrl : useFavicon ? faviconUrl : null;
  if (!url) return null;

  return (

    <img
      src={url}
      width={size}
      height={size}
      loading="lazy"
      decoding="async"
      onError={() => {
        if (useLocal) setLocalErrored(true);
        else if (useFavicon) setFaviconErrored(true);
      }}
      alt=""
      aria-hidden
      className="rounded-sm flex-shrink-0 object-contain"
      style={{ width: size, height: size }}
    />
  );
}

/**
 * Chip de marca neutro/editorial. Logo da marca (quando mapeada/local) fica em
 * destaque num avatar branco; texto do nome em cinza claro. Sem cor saturada
 * por marca — identificação pelo logo + nome.
 * Clicável → navega pra brand page (/alimentos/marca/[slug]) com hero + lista.
 */
function BrandChip({
  brand, query,
}: { brand: string; query: string }) {
  const isActiveSearch = query.trim().toLowerCase() === brand.toLowerCase();
  const hasLogo = brandFaviconUrl(brand) !== null;
  return (
    <Link
      href={`/alimentos/marca/${brandSlug(brand)}`}
      onClick={(e) => e.stopPropagation()}
      className={`inline-flex items-center gap-1 text-[10px] uppercase tracking-wider rounded px-1.5 py-0.5 flex-shrink-0 transition-colors border ${
        isActiveSearch
          ? "bg-[var(--material-active)] border-[var(--color-border-mid)] text-text-primary"
          : "bg-[var(--color-bg2)] border-[var(--color-border)] text-text-muted hover:text-text-primary hover:border-[var(--color-border-mid)]"
      }`}
      title={`Ver tudo de ${brand}`}
    >
      {hasLogo && <BrandLogo brand={brand} size={11} />}
      <span>{brand}</span>
    </Link>
  );
}

function CategoryChip({
  label, count, active, muted, icon: Icon, onClick,
}: { label: string; count: number; active: boolean; muted?: boolean; icon?: LucideIcon; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`flex-shrink-0 inline-flex items-center gap-1.5 text-[11px] font-medium rounded-full px-3 py-1 border transition-colors ${
        active
          ? "bg-brand-primary-soft-15 border-brand-primary-soft-40 text-brand-primary"
          : muted
            ? "bg-background border-[var(--color-border)] text-text-muted/45 hover:text-text-muted hover:border-white/15"
            : "bg-background border-[var(--color-border)] text-text-muted hover:text-text-primary hover:border-white/20"
      }`}
    >
      {Icon && <Icon size={11} strokeWidth={2} />}
      <span>{label}</span>
      <span className={`text-[10px] ${active ? "text-brand-primary/70" : "text-text-muted/60"}`}>{count}</span>
    </button>
  );
}

/**
 * Barra horizontal stackeada com a distribuição calórica de P/L/C.
 * Cada segmento é o % da kcal total que vem daquele macro (P×4, L×9, C×4).
 * Mostra fallback discreto se o item não tem macros.
 */
function MacroBar({ food }: { food: Food }) {
  const p = Number(food.protein_g) || 0;
  const f = Number(food.fat_g) || 0;
  const c = Number(food.carbs_g) || 0;
  const totalKcal = p * 4 + f * 9 + c * 4;

  if (totalKcal === 0) {
    return (
      <div className="h-2 rounded-full bg-[var(--color-hairline)]/40 w-full" aria-label="Sem macros" />
    );
  }

  const pct = (kcal: number) => Math.max(0, Math.min(100, (kcal / totalKcal) * 100));
  const pPct = pct(p * 4);
  const fPct = pct(f * 9);
  const cPct = pct(c * 4);

  return (
    <div className="group/macro relative" title={`P ${p.toFixed(1)}g | L ${f.toFixed(1)}g | C ${c.toFixed(1)}g`}>
      <div className="pointer-events-none absolute left-1/2 top-0 z-20 -translate-x-1/2 -translate-y-[calc(100%+8px)] rounded-full border border-[var(--color-border-mid)] bg-background/95 px-2.5 py-1 text-[10px] font-medium text-text-primary opacity-0 shadow-xl backdrop-blur transition-all duration-200 group-hover/macro:opacity-100 group-hover/macro:-translate-y-[calc(100%+12px)]">
        <span style={{ color: `rgb(${MACRO_COLORS.protein})` }}>P {p.toFixed(1)}g</span>
        <span className="mx-1 text-text-muted/40">|</span>
        <span style={{ color: `rgb(${MACRO_COLORS.fat})` }}>L {f.toFixed(1)}g</span>
        <span className="mx-1 text-text-muted/40">|</span>
        <span style={{ color: `rgb(${MACRO_COLORS.carbs})` }}>C {c.toFixed(1)}g</span>
      </div>
      <div className="flex h-2.5 rounded-full overflow-hidden bg-[var(--color-hairline)]/30 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.04)]">
        {pPct > 0 && (
          <div
            className="h-full transition-[width] duration-500"
            style={{ width: `${pPct}%`, background: `linear-gradient(90deg, rgb(${MACRO_COLORS.protein} / 0.86), rgb(${MACRO_COLORS.protein}))` }}
          />
        )}
        {fPct > 0 && (
          <div
            className="h-full transition-[width] duration-500"
            style={{ width: `${fPct}%`, background: `linear-gradient(90deg, rgb(${MACRO_COLORS.fat} / 0.82), rgb(${MACRO_COLORS.fat}))` }}
          />
        )}
        {cPct > 0 && (
          <div
            className="h-full transition-[width] duration-500"
            style={{ width: `${cPct}%`, background: `linear-gradient(90deg, rgb(${MACRO_COLORS.carbs} / 0.82), rgb(${MACRO_COLORS.carbs}))` }}
          />
        )}
      </div>
    </div>
  );
}
function QuickFilterChip({
  active, spec, onClick,
}: {
  active: boolean;
  spec: { label: string; icon: LucideIcon; rgb: string };
  onClick: () => void;
}) {
  const { label, icon: Icon, rgb } = spec;
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      className="inline-flex items-center gap-1.5 text-[10px] font-medium rounded-full px-2.5 py-1 border transition-colors"
      style={
        active
          ? {
              background: `rgb(${rgb} / 0.12)`,
              borderColor: `rgb(${rgb} / 0.4)`,
              color: `rgb(${rgb})`,
            }
          : {
              background: "var(--color-bg2)",
              borderColor: "var(--color-border)",
              color: "var(--color-muted)",
            }
      }
    >
      <Icon size={11} strokeWidth={2} />
      <span>{label}</span>
    </button>
  );
}

function MacroSlider({
  label, value, min, max, step, suffix, rgb, onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  suffix: string;
  rgb: string;
  onChange: (value: number) => void;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="flex items-center justify-between gap-3 text-[11px]">
        <span className="text-text-muted">{label}</span>
        <strong className="text-text-primary tabular-nums">{value} <span className="text-text-muted/60 font-medium">{suffix}</span></strong>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-[rgb(var(--color-primary-rgb))]"
        style={{ accentColor: `rgb(${rgb})` }}
      />
    </label>
  );
}

function ShimmerBlock({ className = "" }: { className?: string }) {
  return (
    <div className={`relative overflow-hidden rounded bg-white/[0.055] ${className}`}>
      <span className="absolute inset-0 -translate-x-full animate-[food-shimmer_1.25s_infinite] bg-gradient-to-r from-transparent via-white/10 to-transparent" />
    </div>
  );
}

function FoodLoadSkeleton({ viewMode }: { viewMode: ViewMode }) {
  if (viewMode === "table") {
    return (
      <div className="space-y-2">
        <style>{`@keyframes food-shimmer{100%{transform:translateX(100%)}}`}</style>
        {[0, 1, 2].map((item) => (
          <div key={item} className="grid grid-cols-12 gap-3 items-center rounded-input border border-[var(--color-border)] bg-background/45 p-3">
            <ShimmerBlock className="col-span-4 h-5" />
            <ShimmerBlock className="col-span-2 h-2" />
            <ShimmerBlock className="col-span-1 h-4" />
            <ShimmerBlock className="col-span-1 h-4" />
            <ShimmerBlock className="col-span-1 h-4" />
            <ShimmerBlock className="col-span-1 h-4" />
            <ShimmerBlock className="col-span-2 h-6" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
      <style>{`@keyframes food-shimmer{100%{transform:translateX(100%)}}`}</style>
      {[0, 1, 2].map((item) => (
        <div key={item} className="rounded-card border border-[var(--color-border)] bg-background/45 p-4">
          <ShimmerBlock className="h-36 rounded-card" />
          <ShimmerBlock className="mt-4 h-4 w-3/4" />
          <ShimmerBlock className="mt-2 h-3 w-1/2" />
          <ShimmerBlock className="mt-5 h-2.5 w-full rounded-full" />
        </div>
      ))}
    </div>
  );
}

function ViewModeToggle({ mode, onChange }: { mode: ViewMode; onChange: (m: ViewMode) => void }) {
  return (
    <div className="inline-flex bg-background border border-[var(--color-border)] rounded-input p-0.5">
      <button
        onClick={() => onChange("table")}
        title="Tabela compacta"
        aria-pressed={mode === "table"}
        className={`w-7 h-7 flex items-center justify-center rounded-[calc(var(--radius-input)-2px)] transition-colors ${
          mode === "table" ? "bg-[var(--material-active)] text-text-primary" : "text-text-muted hover:text-text-primary"
        }`}
      >
        <List size={13} />
      </button>
      <button
        onClick={() => onChange("cards")}
        title="Cards visuais"
        aria-pressed={mode === "cards"}
        className={`w-7 h-7 flex items-center justify-center rounded-[calc(var(--radius-input)-2px)] transition-colors ${
          mode === "cards" ? "bg-[var(--material-active)] text-text-primary" : "text-text-muted hover:text-text-primary"
        }`}
      >
        <LayoutGrid size={13} />
      </button>
    </div>
  );
}
