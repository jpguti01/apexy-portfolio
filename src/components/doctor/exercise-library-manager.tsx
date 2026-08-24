"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { Dumbbell, Film, Globe, Grid3x3, List, Lock, Loader2, Pencil, Plus, Search, Star, Trash2, X, type LucideIcon } from "lucide-react";
import { ApexyIconBadge, apexyIconToneFromRgb } from "@/components/brand/apexy-icon-badge";
import { createClient } from "@/lib/supabase/client";
import { resolveExerciseMedia } from "@/lib/exercises/media";
import type { Tables } from "@/types/database";
import type { Tier } from "@/lib/tiers";
import { hasAtLeastTier } from "@/lib/tiers";
import { UpgradeProBrandModal } from "./upgrade-pro-brand-modal";
import { UpgradeProExerciseModal } from "./upgrade-pro-exercise-modal";
import { ExerciseDetailModal } from "@/components/exercises/exercise-detail-modal";
import { ExerciseThumb } from "@/components/exercises/exercise-thumb";
import { ExerciseCard } from "@/components/exercises/exercise-card";

type Exercise = Tables<"exercise_library">;

interface Props {
  doctorId: string | null;
  initialExercises: Exercise[];
  doctorTier?: Tier;
}

const MUSCLE_GROUPS = [
  "peito", "costas", "ombro", "biceps", "triceps",
  "quadriceps", "posterior", "gluteo", "panturrilha",
  "abdomen", "antebraco", "trapezio",
  "funcional", "mobilidade", "cardio", "estabilidade",
] as const;

const EQUIPMENT_OPTIONS = [
  "barra", "halteres", "kettlebell", "polia", "máquina",
  "peso corporal", "banda", "anilha", "elástico",
  "smith", "hack-machine", "trap-bar", "landmine",
  "swiss-ball", "swiss-bar", "slider", "sled",
  "battle-rope", "slam-ball", "medicine-ball",
  "TRX", "fitas", "corda", "esteira", "bike",
  "ergometro", "ergometro-remo", "banco", "GHD",
  "parallettes", "agility-ladder", "salto-caixa",
] as const;

const FAVORITES_KEY = "apex-exercise-favorites-v1";
const VIEW_MODE_KEY = "apex-exercise-view-mode-v1";

type ViewMode = "list" | "grid";

type FormState = Omit<Exercise, "id" | "created_at" | "updated_at" | "doctor_id"> & { id?: string };
type SourceFilter = "all" | "mine" | "public";
type SortKey = "name" | "media_ready" | "recent";

function slugify(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "") // strip accents
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function emptyForm(): FormState {
  return {
    name: "",
    brand: null,
    muscle_group: "peito",
    equipment: null,
    default_sets: null,
    default_reps: null,
    default_rest_seconds: null,
    notes: null,
    is_public: false,
    required_tier: "free",
    slug: null,
    primary_muscles: [],
    secondary_muscles: [],
    movement_pattern: null,
    mechanic: null,
    force_type: null,
    difficulty: null,
    unilateral: false,
    plane_of_motion: null,
    execution_steps: [],
    common_mistakes: [],
    breathing_pattern: null,
    tempo_default: null,
    rpe_range: null,
    contraindications: [],
    regression_of: null,
    progression_to: null,
    preview_url: null,
    model_url: null,
    thumbnail_url: null,
    demo_video_url: null,
    search_aliases: [],
    tags: [],
    animation_clip: null,
    camera_preset: "three_quarter",
    playback_speed: 1,
    image_start_url: null,
    image_end_url: null,
    media_source: "unknown",
    media_review_status: "needs_review",
    media_review_notes: null,
    animation_status: null,
    mixamo_animation_id: null,
    prop_files: null,
    render_status: null,
  };
}

export function ExerciseLibraryManager({
  doctorId,
  initialExercises,
  doctorTier = "master",
}: Props) {
  const [exercises, setExercises] = useState(initialExercises);
  const [query, setQuery] = useState("");
  const [filterGroup, setFilterGroup] = useState<string>("");
  const [sortKey, setSortKey] = useState<SortKey>("name");
  const [viewMode, setViewMode] = useState<ViewMode>("list");
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>("all");
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [favorites, setFavorites] = useState<Set<string>>(new Set());
  const [editing, setEditing] = useState<FormState | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const [exerciseUpgradeFor, setExerciseUpgradeFor] = useState<{
    name: string;
    tier: "pro" | "master";
  } | null>(null);
  const [isPending, startTransition] = useTransition();
  const [detailExercise, setDetailExercise] = useState<Exercise | null>(null);

  const hasPro = hasAtLeastTier(doctorTier, "pro");

  useEffect(() => {
    try {
      const raw = localStorage.getItem(FAVORITES_KEY);
      if (raw) { const arr = JSON.parse(raw); if (Array.isArray(arr)) setFavorites(new Set(arr)); }
    } catch {}
    try {
      const v = localStorage.getItem(VIEW_MODE_KEY);
      if (v === "list" || v === "grid") setViewMode(v);
    } catch {}
  }, []);

  function changeViewMode(mode: ViewMode) {
    setViewMode(mode);
    try { localStorage.setItem(VIEW_MODE_KEY, mode); } catch {}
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
    const mediaReady = exercises.filter((exercise) => resolveExerciseMedia(exercise).hasAnyVisual).length;
    const mediaPending = exercises.length - mediaReady;
    return {
      total: exercises.length,
      mediaReady,
      mediaPending,
      mineCount: exercises.filter((e) => e.doctor_id === doctorId).length,
      publicCount: exercises.filter((e) => e.is_public).length,
      favCount: exercises.filter((e) => favorites.has(e.id)).length,
    };
  }, [exercises, doctorId, favorites]);

  // Contagem por grupo muscular considerando apenas filtros de fonte/favoritos.
  const groupCounts = useMemo(() => {
    const counts: Record<string, number> = Object.fromEntries(MUSCLE_GROUPS.map((g) => [g, 0]));
    let other = 0;
    let total = 0;
    for (const e of exercises) {
      if (onlyFavorites && !favorites.has(e.id)) continue;
      if (sourceFilter === "mine" && e.doctor_id !== doctorId) continue;
      if (sourceFilter === "public" && !e.is_public) continue;
      total++;
      if (e.muscle_group && counts[e.muscle_group] !== undefined) counts[e.muscle_group]++;
      else other++;
    }
    return { counts, other, total };
  }, [exercises, sourceFilter, onlyFavorites, favorites, doctorId]);

  const filtered = useMemo(() => {
    const q = query.toLowerCase().trim();
    let result = exercises.filter((e) => {
      if (filterGroup && e.muscle_group !== filterGroup) return false;
      if (onlyFavorites && !favorites.has(e.id)) return false;
      if (sourceFilter === "mine" && e.doctor_id !== doctorId) return false;
      if (sourceFilter === "public" && !e.is_public) return false;
      if (!q) return true;
      return (
        e.name.toLowerCase().includes(q) ||
        (e.brand ?? "").toLowerCase().includes(q) ||
        (e.muscle_group ?? "").toLowerCase().includes(q) ||
        (e.equipment ?? "").toLowerCase().includes(q)
      );
    });
    if (sortKey === "name") result = [...result].sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
    else if (sortKey === "media_ready") result = [...result].sort((a, b) => Number(resolveExerciseMedia(b).hasAnyVisual) - Number(resolveExerciseMedia(a).hasAnyVisual));
    else if (sortKey === "recent") result = [...result].sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime());
    return result;
  }, [exercises, query, filterGroup, onlyFavorites, favorites, sourceFilter, sortKey, doctorId]);

  function onEditField<K extends keyof FormState>(k: K, v: FormState[K]) {
    if (!editing) return;
    setEditing({ ...editing, [k]: v });
  }

  async function save() {
    if (!editing || !editing.name.trim()) return;
    const supabase = createClient();
    setSaveError(null);
    startTransition(async () => {
      const payload = {
        name: editing.name,
        brand: editing.brand?.trim() ? editing.brand.trim() : null,
        muscle_group: editing.muscle_group,
        equipment: editing.equipment?.trim() ? editing.equipment.trim() : null,
        default_sets: editing.default_sets === null ? null : Number(editing.default_sets),
        default_reps: editing.default_reps?.trim() ? editing.default_reps.trim() : null,
        default_rest_seconds: editing.default_rest_seconds === null ? null : Number(editing.default_rest_seconds),
        notes: editing.notes?.trim() ? editing.notes.trim() : null,
        is_public: editing.is_public,
      };
      if (editing.id) {
        const { data, error } = await supabase
          .from("exercise_library")
          .update({ ...payload, updated_at: new Date().toISOString() })
          .eq("id", editing.id)
          .select()
          .single();
        if (error || !data) { setSaveError("Não foi possível salvar."); return; }
        setExercises((prev) => prev.map((e) => (e.id === data.id ? (data as Exercise) : e)));
      } else {
        // Novos rows ganham defaults derivados — consistente com backfill (slug do name, primary_muscles do muscle_group).
        const baseSlug = slugify(editing.name.trim());
        const insertPayload = {
          ...payload,
          doctor_id: doctorId,
          slug: baseSlug,
          primary_muscles: [editing.muscle_group],
        };
        let { data, error } = await supabase
          .from("exercise_library")
          .insert(insertPayload)
          .select()
          .single();
        // Slug colidiu (UNIQUE partial) — retry com sufixo aleatório
        if (error && error.code === "23505" && error.message.includes("slug")) {
          insertPayload.slug = `${baseSlug}-${Math.random().toString(36).slice(2, 8)}`;
          ({ data, error } = await supabase
            .from("exercise_library")
            .insert(insertPayload)
            .select()
            .single());
        }
        if (error || !data) { setSaveError("Não foi possível salvar."); return; }
        setExercises((prev) => [...prev, data as Exercise]);
      }
      setEditing(null);
    });
  }

  async function remove(id: string) {
    if (!confirm("Remover este exercício da biblioteca?")) return;
    const supabase = createClient();
    const prev = exercises;
    setSaveError(null);
    setExercises((x) => x.filter((e) => e.id !== id));
    const { error } = await supabase.from("exercise_library").delete().eq("id", id);
    if (error) { setExercises(prev); setSaveError("Não foi possível remover."); } else { favorites.delete(id); }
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
          <span className="opacity-80 group-hover:opacity-100">— libere catálogo de marcas e exercícios privados</span>
        </button>
      )}

      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        <StatCard label="Total" value={stats.total} hint={`${stats.mineCount} seus · ${stats.publicCount} públicos`} rgb="var(--color-primary-rgb)" />
        <StatCard label="Mídia pronta" value={stats.mediaReady} hint={`${stats.mediaPending} pendentes`} rgb="245 158 11" />
        <StatCard label="Favoritos" value={stats.favCount} hint="salvos localmente" rgb="234 179 8" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 space-y-3">
          <div className="bg-surface rounded-card border border-[var(--color-border)] p-3 space-y-3">
            <div className="flex flex-col md:flex-row gap-2">
              <div className="relative flex-1">
                <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Buscar por exercício, equipamento ou grupo muscular…"
                  className="w-full bg-background border border-[var(--color-border)] rounded-input pl-9 pr-8 py-2 text-sm text-text-primary outline-none focus:border-[var(--color-border-mid)]"
                />
                {query && (
                  <button onClick={() => setQuery("")} className="absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 flex items-center justify-center text-text-muted hover:text-text-primary" aria-label="Limpar">
                    <X size={12} />
                  </button>
                )}
              </div>
              <select value={sortKey} onChange={(e) => setSortKey(e.target.value as SortKey)} className="bg-background border border-[var(--color-border)] rounded-input px-3 py-2 text-xs text-text-primary outline-none">
                <option value="name">Nome (A-Z)</option>
                <option value="media_ready">Midia primeiro</option>
                <option value="recent">Mais recentes</option>
              </select>
              {/* Toggle Lista / Grid */}
              <div className="inline-flex bg-background border border-[var(--color-border)] rounded-input p-0.5" role="group" aria-label="Modo de visualização">
                <button
                  type="button"
                  onClick={() => changeViewMode("list")}
                  className={`w-8 h-8 flex items-center justify-center rounded-input transition-colors ${viewMode === "list" ? "bg-brand-primary text-app-bg" : "text-text-muted hover:text-text-primary"}`}
                  aria-label="Visualização em lista"
                  aria-pressed={viewMode === "list"}
                  title="Lista"
                >
                  <List size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => changeViewMode("grid")}
                  className={`w-8 h-8 flex items-center justify-center rounded-input transition-colors ${viewMode === "grid" ? "bg-brand-primary text-app-bg" : "text-text-muted hover:text-text-primary"}`}
                  aria-label="Visualização em grade"
                  aria-pressed={viewMode === "grid"}
                  title="Grade"
                >
                  <Grid3x3 size={14} />
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex bg-background border border-[var(--color-border)] rounded-input p-0.5">
                {[{ id: "all", label: "Todos" }, { id: "mine", label: "Meus" }, { id: "public", label: "Público" }].map((s) => (
                  <button
                    key={s.id}
                    onClick={() => setSourceFilter(s.id as SourceFilter)}
                    className={`px-2.5 py-1 text-[11px] font-medium rounded-[calc(var(--radius-input)-2px)] transition-colors ${sourceFilter === s.id ? "bg-[var(--material-active)] text-text-primary" : "text-text-muted hover:text-text-primary"}`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
              <button
                onClick={() => setOnlyFavorites((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium rounded-input transition-colors ${onlyFavorites ? "bg-[#EAB308]/10 border border-[#EAB308]/30 text-[#EAB308]" : "bg-background border border-[var(--color-border)] text-text-muted hover:text-text-primary"}`}
              >
                <Star size={11} fill={onlyFavorites ? "currentColor" : "none"} />Favoritos
              </button>
              <div className="ml-auto flex items-center gap-2">
                <button
                  onClick={() => setEditing(emptyForm())}
                  className="inline-flex items-center gap-1.5 text-xs font-medium bg-brand-primary text-on-primary rounded-input px-3 py-1.5 active:scale-[0.98] transition-transform"
                >
                  <Plus size={12} />Novo
                </button>
              </div>
            </div>

            <div className="flex gap-1.5 overflow-x-auto pb-1 -mx-1 px-1 [scrollbar-width:thin]">
              <CategoryChip label="Todos" count={groupCounts.total} active={!filterGroup} onClick={() => setFilterGroup("")} />
              {MUSCLE_GROUPS.map((g) => {
                const n = groupCounts.counts[g] ?? 0;
                if (n === 0 && filterGroup !== g) return null;
                return (
                  <CategoryChip key={g} label={g} count={n} active={filterGroup === g} onClick={() => setFilterGroup(filterGroup === g ? "" : g)} />
                );
              })}
            </div>
          </div>

          {saveError && <p className="text-xs text-danger bg-danger/10 border border-danger/30 rounded-input px-3 py-2">{saveError}</p>}

          {filtered.length === 0 ? (
            <div className="bg-surface rounded-card border border-[var(--color-border)] p-10 text-center">
              <p className="text-sm text-text-muted">{exercises.length === 0 ? "Nenhum exercício na biblioteca ainda." : "Nenhum resultado pros filtros atuais."}</p>
            </div>
          ) : (
            (() => {
              const groupedView = !filterGroup && !query.trim() && sortKey === "name";
              const renderRow = (e: Exercise) => {
                const isFav = favorites.has(e.id);
                const ownedByMe = e.doctor_id === doctorId;
                const isPro = e.required_tier === "pro" || e.required_tier === "master";
                const media = resolveExerciseMedia(e);
                const openExercise = () => {
                  if (isPro && !hasPro) {
                    setExerciseUpgradeFor({ name: e.name, tier: (e.required_tier as "pro" | "master") ?? "pro" });
                    return;
                  }
                  setDetailExercise(e);
                };
                return (
                  <div
                    key={e.id}
                    onClick={openExercise}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(ev) => {
                      if (ev.key === "Enter" || ev.key === " ") {
                        ev.preventDefault();
                        openExercise();
                      }
                    }}
                    className="grid grid-cols-12 gap-2 items-center px-4 py-2.5 text-sm hover:bg-[var(--material-card)] transition-colors cursor-pointer"
                  >
                    <div className="col-span-8 min-w-0 flex items-center gap-2.5">
                      <ExerciseThumb
                        src={media.posterUrl}
                        previewSrc={media.previewUrl}
                        name={e.name}
                        muscleGroup={e.muscle_group}
                        equipment={e.equipment}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <p className="text-text-primary font-medium truncate">{e.name}</p>
                          {e.brand && (
                            <span className="text-[10px] uppercase tracking-wider text-[#9cc84a] bg-[#9cc84a]/10 border border-[#9cc84a]/20 rounded px-1.5 py-0.5 flex-shrink-0">
                              {e.brand}
                            </span>
                          )}
                          {media.needsMediaReview && (
                            <span className="text-[10px] uppercase tracking-wider text-[#F59E0B] bg-[#F59E0B]/10 border border-[#F59E0B]/25 rounded px-1.5 py-0.5 flex-shrink-0">
                              Revisar midia
                            </span>
                          )}
                          {e.is_public && !isPro && <span title="Público"><Globe size={10} className="text-[#9cc84a] flex-shrink-0" /></span>}
                          {isPro && !hasPro && (
                            <span className="ml-2 inline-flex items-center gap-1 text-[10px] uppercase tracking-wider font-bold rounded-full px-1.5 py-0.5 bg-brand-primary-soft-15 text-brand-primary">
                              <Lock size={9} aria-hidden="true" />
                              {e.required_tier === "master" ? "Master" : "Pro"}
                            </span>
                          )}
                          {isPro && hasPro && (
                            <span title="Catálogo Pro" className="inline-flex items-center gap-0.5 text-[9px] uppercase tracking-wider text-[#EAB308] bg-[#EAB308]/10 border border-[#EAB308]/30 rounded px-1 py-0.5 flex-shrink-0">
                              <Lock size={8} />Pro
                            </span>
                          )}
                        </div>
                        <p className="text-[10px] text-text-muted">
                          {e.muscle_group}{e.equipment ? ` · ${e.equipment}` : ""}
                        </p>
                      </div>
                    </div>
                    <div className="col-span-2 flex items-center justify-end gap-1.5 text-[10px] text-text-muted">
                      <Film size={11} aria-hidden="true" className={media.hasAnyVisual ? "text-brand-primary" : "text-text-faint"} />
                      <span>{media.hasAnyVisual ? "Pronta" : "Pendente"}</span>
                    </div>
                    <div className="col-span-2 flex items-center justify-end gap-0.5">
                      <button
                        onClick={(ev) => { ev.stopPropagation(); toggleFavorite(e.id); }}
                        className={`w-6 h-6 flex items-center justify-center rounded transition-colors ${isFav ? "text-[#EAB308]" : "text-text-muted hover:text-[#EAB308]"}`}
                        title={isFav ? "Desfavoritar" : "Favoritar"}
                      >
                        <Star size={12} fill={isFav ? "currentColor" : "none"} />
                      </button>
                      {ownedByMe && (
                        <>
                          <button
                            onClick={(ev) => { ev.stopPropagation(); setEditing({ ...e } as FormState); }}
                            className="w-6 h-6 flex items-center justify-center rounded text-text-muted hover:text-brand-primary transition-colors"
                            title="Editar"
                          >
                            <Pencil size={11} />
                          </button>
                          <button
                            onClick={(ev) => { ev.stopPropagation(); remove(e.id); }}
                            className="w-6 h-6 flex items-center justify-center rounded text-text-muted hover:text-danger transition-colors"
                            title="Remover"
                          >
                            <Trash2 size={11} />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              };

              // ====== GRID VIEW (Mercado Livre style) ======
              if (viewMode === "grid") {
                const handleCardClick = (e: Exercise) => {
                  const isPro = e.required_tier === "pro" || e.required_tier === "master";
                  if (isPro && !hasPro) {
                    setExerciseUpgradeFor({ name: e.name, tier: (e.required_tier as "pro" | "master") ?? "pro" });
                  } else {
                    setDetailExercise(e);
                  }
                };
                if (groupedView) {
                  return (
                    <div className="space-y-6">
                      {MUSCLE_GROUPS.map((group) => {
                        const items = filtered.filter((e) => e.muscle_group === group);
                        if (items.length === 0) return null;
                        return (
                          <section key={group}>
                            <header className="flex items-center justify-between mb-3">
                              <span className="text-xs font-semibold uppercase tracking-widest text-text-primary">{group}</span>
                              <span className="text-xs text-text-muted">{items.length}</span>
                            </header>
                            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-3">
                              {items.map((e) => (
                                <ExerciseCard
                                  key={e.id}
                                  exercise={e}
                                  onClick={() => handleCardClick(e)}
                                  isFavorite={favorites.has(e.id)}
                                  onToggleFavorite={() => toggleFavorite(e.id)}
                                  isLocked={(e.required_tier === "pro" || e.required_tier === "master") && !hasPro}
                                  lockedTier={e.required_tier === "master" ? "master" : e.required_tier === "pro" ? "pro" : null}
                                  hasPro={hasPro}
                                />
                              ))}
                            </div>
                          </section>
                        );
                      })}
                    </div>
                  );
                }
                return (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-3">
                    {filtered.map((e) => (
                      <ExerciseCard
                        key={e.id}
                        exercise={e}
                        onClick={() => handleCardClick(e)}
                        isFavorite={favorites.has(e.id)}
                        onToggleFavorite={() => toggleFavorite(e.id)}
                        isLocked={(e.required_tier === "pro" || e.required_tier === "master") && !hasPro}
                        lockedTier={e.required_tier === "master" ? "master" : e.required_tier === "pro" ? "pro" : null}
                        hasPro={hasPro}
                      />
                    ))}
                  </div>
                );
              }

              // ====== LIST VIEW (default) ======
              return (
                <div className="bg-surface rounded-card border border-[var(--color-border)] overflow-clip">
                  <div className="sticky top-0 z-10 grid grid-cols-12 gap-2 px-4 py-2 text-[10px] uppercase tracking-widest text-text-muted bg-surface/95 backdrop-blur-sm border-b border-[var(--color-border)] shadow-[0_1px_0_0_rgba(255,255,255,0.04)]">
                    <div className="col-span-8">Exercicio</div>
                    <div className="col-span-2 text-right">Midia</div>
                    <div className="col-span-2"></div>
                  </div>
                  {groupedView ? (
                    <div>
                      {MUSCLE_GROUPS.map((group) => {
                        const items = filtered.filter((e) => e.muscle_group === group);
                        if (items.length === 0) return null;
                        return (
                          <section key={group}>
                            <header className="px-4 py-1.5 bg-[var(--material-card)]/50 border-y border-[var(--color-border)] flex items-center justify-between">
                              <span className="text-[10px] font-semibold uppercase tracking-widest text-text-primary">{group}</span>
                              <span className="text-[10px] text-text-muted">{items.length}</span>
                            </header>
                            <div className="divide-y divide-[var(--color-hairline)]">{items.map(renderRow)}</div>
                          </section>
                        );
                      })}
                      {(() => {
                        const other = filtered.filter((e) => !(MUSCLE_GROUPS as readonly string[]).includes(e.muscle_group));
                        if (other.length === 0) return null;
                        return (
                          <section>
                            <header className="px-4 py-1.5 bg-[var(--material-card)]/50 border-y border-[var(--color-border)] flex items-center justify-between">
                              <span className="text-[10px] font-semibold uppercase tracking-widest text-text-muted">Outros</span>
                              <span className="text-[10px] text-text-muted">{other.length}</span>
                            </header>
                            <div className="divide-y divide-[var(--color-hairline)]">{other.map(renderRow)}</div>
                          </section>
                        );
                      })()}
                    </div>
                  ) : (
                    <div className="divide-y divide-[var(--color-hairline)]">{filtered.map(renderRow)}</div>
                  )}
                </div>
              );
            })()
          )}
        </div>

        <div>
          {editing ? (
            <div className="bg-surface rounded-card border border-[var(--color-border)] p-5 sticky top-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-semibold text-text-primary">{editing.id ? "Editar exercício" : "Novo exercício"}</h3>
                <button onClick={() => setEditing(null)} className="w-6 h-6 flex items-center justify-center text-text-muted hover:text-text-primary transition-colors" aria-label="Fechar">
                  <X size={13} />
                </button>
              </div>
              <div className="space-y-3">
                <Field label="Nome">
                  <input
                    autoFocus
                    value={editing.name}
                    onChange={(ev) => onEditField("name", ev.target.value)}
                    className="inp"
                    placeholder="ex: Supino reto com barra"
                  />
                </Field>
                <Field label="Marca (opcional)">
                  {hasPro ? (
                    <input
                      value={editing.brand ?? ""}
                      onChange={(ev) => onEditField("brand", ev.target.value || null)}
                      className="inp"
                      placeholder="ex: Smith Machine, TRX…"
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() => setUpgradeOpen(true)}
                      className="w-full inline-flex items-center justify-between gap-2 text-left bg-background border border-[var(--color-border)] rounded-input px-3 py-1.5 text-[13px] text-text-muted hover:border-[#EAB308]/40 hover:text-text-primary transition-colors"
                    >
                      <span className="truncate">Disponível no plano Pro — toque para ver</span>
                      <Lock size={11} className="text-[#EAB308] flex-shrink-0" />
                    </button>
                  )}
                </Field>
                <Field label="Grupo muscular">
                  <select
                    value={editing.muscle_group}
                    onChange={(ev) => onEditField("muscle_group", ev.target.value)}
                    className="inp"
                  >
                    {MUSCLE_GROUPS.map((g) => <option key={g} value={g}>{g}</option>)}
                  </select>
                </Field>
                <Field label="Equipamento">
                  <select
                    value={editing.equipment ?? ""}
                    onChange={(ev) => onEditField("equipment", ev.target.value || null)}
                    className="inp"
                  >
                    <option value="">—</option>
                    {EQUIPMENT_OPTIONS.map((u) => <option key={u} value={u}>{u}</option>)}
                  </select>
                </Field>
                <div className="hidden">
                  <Field label="Séries">
                    <input
                      type="number"
                      step="1"
                      value={editing.default_sets ?? ""}
                      onChange={(ev) => onEditField("default_sets", ev.target.value === "" ? null : Number(ev.target.value))}
                      className="inp"
                    />
                  </Field>
                  <Field label="Reps">
                    <input
                      value={editing.default_reps ?? ""}
                      onChange={(ev) => onEditField("default_reps", ev.target.value || null)}
                      className="inp"
                      placeholder="10-12"
                    />
                  </Field>
                  <Field label="Rest (s)">
                    <input
                      type="number"
                      step="5"
                      value={editing.default_rest_seconds ?? ""}
                      onChange={(ev) => onEditField("default_rest_seconds", ev.target.value === "" ? null : Number(ev.target.value))}
                      className="inp"
                    />
                  </Field>
                </div>
                <Field label="Notas (opcional)">
                  <textarea
                    rows={3}
                    value={editing.notes ?? ""}
                    onChange={(ev) => onEditField("notes", ev.target.value || null)}
                    className="inp resize-none"
                    placeholder="Cadência, dicas de execução, variações…"
                  />
                </Field>
                <div className="flex gap-2 pt-2">
                  <button
                    onClick={() => setEditing(null)}
                    className="flex-1 text-xs text-text-muted border border-[var(--color-border)] rounded-input py-2 hover:border-white/20"
                  >
                    Cancelar
                  </button>
                  <button
                    onClick={save}
                    disabled={isPending || !editing.name.trim()}
                    className="flex-1 text-xs font-medium bg-brand-primary text-on-primary rounded-input py-2 disabled:opacity-60 flex items-center justify-center gap-2"
                  >
                    {isPending ? <><Loader2 size={11} className="animate-spin" />Salvando…</> : "Salvar"}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-surface rounded-card border border-[var(--color-border)] p-6 sticky top-6">
              <p className="text-sm text-text-primary font-medium mb-2">Sua biblioteca</p>
              <p className="text-xs text-text-muted leading-relaxed">
                Selecione um item para ver detalhes, editar taxonomia ou anexar midia aprovada. Series, repeticoes e descanso ficam no plano de treino.
              </p>
              {!hasPro && (
                <button
                  type="button"
                  onClick={() => setUpgradeOpen(true)}
                  className="text-left mt-3 w-full text-[11px] text-[#EAB308] hover:text-[#FACC15] leading-relaxed transition-colors"
                >
                  <Lock size={10} className="inline -mt-0.5 mr-1" />
                  Catálogo de marcas e exercícios privados requerem plano Pro.
                </button>
              )}
              <button
                onClick={() => setEditing(emptyForm())}
                className="mt-4 w-full inline-flex items-center justify-center gap-1.5 text-xs font-medium bg-brand-primary text-on-primary rounded-input px-3 py-2 active:scale-[0.98] transition-transform"
              >
                <Plus size={12} />Novo exercício
              </button>
            </div>
          )}
        </div>
      </div>

      <UpgradeProBrandModal open={upgradeOpen} onClose={() => setUpgradeOpen(false)} />
      <UpgradeProExerciseModal
        open={exerciseUpgradeFor !== null}
        onClose={() => setExerciseUpgradeFor(null)}
        exerciseName={exerciseUpgradeFor?.name}
        requiredTier={exerciseUpgradeFor?.tier}
      />
      <ExerciseDetailModal exercise={detailExercise} onClose={() => setDetailExercise(null)} />
    </div>
  );
}

function StatCard({ label, value, hint, rgb, icon }: { label: string; value: number | string; hint?: string; rgb: string; icon?: LucideIcon }) {
  const Icon = icon ?? (label.toLowerCase().includes("mídia") ? Film : label === "Favoritos" ? Star : Dumbbell);

  return (
    <div
      className="group relative overflow-hidden rounded-card border border-[var(--color-border)] bg-[var(--color-bg2)] p-4 transition-all duration-300 hover:-translate-y-0.5 hover:border-[var(--color-border-mid)] md:p-5"
      style={{
        boxShadow: "inset 0 1px 0 rgba(255,255,255,0.035)",
      }}
    >
      <span
        aria-hidden
        className="absolute -right-12 -top-14 h-28 w-28 rounded-full opacity-0 blur-3xl transition-opacity duration-300 group-hover:opacity-100"
        style={{ background: `rgb(${rgb} / 0.18)` }}
      />
      <span
        aria-hidden
        className="absolute inset-x-4 top-0 h-px opacity-55"
        style={{ background: `linear-gradient(90deg, transparent, rgb(${rgb} / 0.36), transparent)` }}
      />
      <ApexyIconBadge icon={Icon} rgb={rgb} tone={apexyIconToneFromRgb(rgb)} size="md" className="mb-3 group-hover:scale-105 group-hover:-rotate-2" />
      <p className="text-2xl font-syne font-bold tabular-nums text-text-primary" style={{ letterSpacing: "0" }}>{value}</p>
      <p className="mt-1 text-xs text-text-muted">{label}</p>
      {hint && <p className="mt-1 text-[10px] text-text-muted/70">{hint}</p>}
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-[10px] uppercase tracking-widest text-text-muted block mb-1">{label}</span>
      {children}
    </label>
  );
}

function CategoryChip({ label, count, active, onClick }: { label: string; count: number; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`flex-shrink-0 inline-flex items-center gap-1.5 text-[11px] font-medium rounded-full px-3 py-1 border transition-colors ${
        active
          ? "bg-brand-primary-soft-15 border-brand-primary-soft-40 text-brand-primary"
          : "bg-background border-[var(--color-border)] text-text-muted hover:text-text-primary hover:border-white/20"
      }`}
    >
      <span>{label}</span>
      <span className={`text-[10px] ${active ? "text-brand-primary/70" : "text-text-muted/60"}`}>{count}</span>
    </button>
  );
}
