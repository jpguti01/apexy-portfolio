"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Dumbbell, FileText, Loader2, MessageCircle, Sparkles, Utensils, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { SaveReviewButton } from "@/app/(doctor)/prescricoes/_components/save-review-button";

interface Props {
  open: boolean;
  onClose: () => void;
  planId: string | null;
  planType: "nutrition" | "workout" | null;
  onSend?: () => void;
}

type NutritionFood = {
  name?: string;
  quantity?: number;
  unit?: string;
  weight_g?: number;
  grams?: number;
  protein_g?: number;
  carbs_g?: number;
  fat_g?: number;
  calories?: number;
  kcal?: number;
};

type NutritionMeal = {
  meal_type: string;
  time: string | null;
  foods_json: Array<NutritionFood>;
  observations: string | null;
};

type MealTotals = {
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
};

type WorkoutExercise = {
  name: string;
  sets: number;
  reps: string;
  rest_seconds: number | null;
  notes: string | null;
};

function formatFoodPortion(food: NutritionFood): string {
  const grams = food.weight_g ?? food.grams;
  const hasMeaningfulQty =
    food.quantity != null &&
    food.unit &&
    food.unit.toLowerCase() !== "porção" &&
    food.unit.toLowerCase() !== "porcao" &&
    food.unit.toLowerCase() !== "unidade(s)";

  if (grams && hasMeaningfulQty) return `${grams}g · ${food.quantity} ${food.unit}`;
  if (grams) return `${grams}g`;
  if (food.quantity != null && food.unit) return `${food.quantity} ${food.unit}`;
  return "";
}

function cleanFoodName(name: string | undefined) {
  if (!name) return "-";

  return name
    .replace(/\s*\(\s*\d+(?:[,.]\d+)?\s*(?:g|kg|ml|l|un|unidade)\s*\)\s*$/i, "")
    .replace(/\b(?:caixa|lata|pacote|pote|garrafa)\s+\d+(?:[,.]\d+)?\s*(?:g|kg|ml|l)\b/gi, "")
    .replace(/\bGomes Da Costa\b/gi, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function mealTotals(meal: NutritionMeal): MealTotals {
  return meal.foods_json.reduce<MealTotals>(
    (acc, food) => {
      acc.kcal += Number(food.calories ?? food.kcal) || 0;
      acc.protein += Number(food.protein_g) || 0;
      acc.carbs += Number(food.carbs_g) || 0;
      acc.fat += Number(food.fat_g) || 0;
      return acc;
    },
    { kcal: 0, protein: 0, carbs: 0, fat: 0 },
  );
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

export function PlanDetailModal({ open, onClose, planId, planType, onSend }: Props) {
  const [title, setTitle] = useState("");
  const [patientName, setPatientName] = useState("");
  const [patientId, setPatientId] = useState<string | null>(null);
  const [patientAvatarUrl, setPatientAvatarUrl] = useState<string | null>(null);
  const [nutritionMeals, setNutritionMeals] = useState<NutritionMeal[]>([]);
  const [workoutExercises, setWorkoutExercises] = useState<WorkoutExercise[]>([]);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open || !planId || !planType) return;
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      setInfo(null);
      const supabase = createClient();

      if (planType === "nutrition") {
        const { data: plan, error: planErr } = await supabase
          .from("nutrition_plans")
          .select(`id, title, patient_id, patients!nutrition_plans_patient_id_fkey (profiles!patients_profile_id_fkey (name, avatar_url))`)
          .eq("id", planId!)
          .single();

        if (planErr || !plan) {
          if (!cancelled) setError("Não foi possível carregar.");
          setLoading(false);
          return;
        }

        const pdata = Array.isArray(plan.patients) ? plan.patients[0] : plan.patients;
        const pprof = pdata ? (Array.isArray(pdata.profiles) ? pdata.profiles[0] : pdata.profiles) : null;

        const { data: meals } = await supabase
          .from("nutrition_plan_meals")
          .select("meal_type, time, foods_json, observations, sort_order")
          .eq("plan_id", planId!)
          .order("sort_order", { ascending: true });

        if (cancelled) return;
        setTitle(plan.title);
        setPatientId(plan.patient_id ?? null);
        setPatientName(pprof?.name ?? "Paciente");
        setPatientAvatarUrl(pprof?.avatar_url ?? null);
        setNutritionMeals(
          (meals ?? []).map((meal) => ({
            meal_type: meal.meal_type,
            time: meal.time,
            observations: meal.observations,
            foods_json: Array.isArray(meal.foods_json) ? (meal.foods_json as NutritionMeal["foods_json"]) : [],
          })),
        );
      } else {
        const { data: plan, error: planErr } = await supabase
          .from("workout_plans")
          .select(`id, title, description, day_of_week, patients!workout_plans_patient_id_fkey (profiles!patients_profile_id_fkey (name, avatar_url))`)
          .eq("id", planId!)
          .single();

        if (planErr || !plan) {
          if (!cancelled) setError("Não foi possível carregar.");
          setLoading(false);
          return;
        }

        const pdata = Array.isArray(plan.patients) ? plan.patients[0] : plan.patients;
        const pprof = pdata ? (Array.isArray(pdata.profiles) ? pdata.profiles[0] : pdata.profiles) : null;

        const { data: exercises } = await supabase
          .from("workout_plan_exercises")
          .select("name, sets, reps, rest_seconds, notes")
          .eq("plan_id", planId!);

        if (cancelled) return;
        setTitle(plan.title);
        setPatientName(pprof?.name ?? "Paciente");
        setPatientAvatarUrl(pprof?.avatar_url ?? null);
        setWorkoutExercises((exercises ?? []) as WorkoutExercise[]);
      }

      if (!cancelled) setLoading(false);
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [open, planId, planType]);

  const nutritionTotals = useMemo(
    () =>
      nutritionMeals.reduce(
        (acc, meal) => {
          const totals = mealTotals(meal);
          acc.kcal += totals.kcal;
          acc.protein += totals.protein;
          acc.carbs += totals.carbs;
          acc.fat += totals.fat;
          return acc;
        },
        { kcal: 0, protein: 0, carbs: 0, fat: 0 },
      ),
    [nutritionMeals],
  );

  async function sendWhatsApp() {
    if (!planId || !planType) return;
    setSending(true);
    setError(null);
    setInfo(null);

    try {
      const res = await fetch("/api/prescricoes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "send_whatsapp", plan_type: planType, plan_id: planId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Erro");
      setInfo("Enviado para o WhatsApp.");
      onSend?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro");
    } finally {
      setSending(false);
    }
  }

  const Icon = planType === "nutrition" ? Utensils : Dumbbell;

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          onClick={onClose}
        >
          <div className="absolute inset-0 bg-black/70 backdrop-blur-md" />
          <motion.div
            initial={{ y: 18, scale: 0.965, filter: "blur(10px)" }}
            animate={{ y: 0, scale: 1, filter: "blur(0px)" }}
            exit={{ y: 18, scale: 0.965, filter: "blur(10px)" }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            onClick={(event) => event.stopPropagation()}
            className="relative flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-[32px] border border-white/[0.09] bg-[linear-gradient(145deg,rgba(255,255,255,0.075),rgba(255,255,255,0.025)_46%,rgba(0,0,0,0.28))] shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_40px_120px_rgba(0,0,0,0.55)] backdrop-blur-2xl"
          >
            <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[rgb(var(--color-primary-rgb)/0.13)] blur-3xl" />

            <header className="relative z-10 flex items-start gap-4 border-b border-white/[0.08] px-6 py-5">
              {patientAvatarUrl ? (
                <img
                  src={patientAvatarUrl}
                  alt={patientName}
                  className="h-12 w-12 flex-shrink-0 rounded-2xl object-cover"
                  style={{ border: "1px solid rgb(var(--color-primary-rgb) / 0.3)" }}
                />
              ) : (
                <div className="grid h-12 w-12 flex-shrink-0 place-items-center rounded-2xl border border-[rgb(var(--color-primary-rgb)/0.25)] bg-[rgb(var(--color-primary-rgb)/0.1)] text-sm font-extrabold text-brand-primary">
                  {patientName ? initials(patientName) : <Icon size={18} />}
                </div>
              )}

              <div className="min-w-0 flex-1">
                <div className="mb-1 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-brand-primary">
                  <Sparkles size={12} />
                  Visualização rápida
                </div>
                <h2 className="truncate text-xl font-extrabold leading-tight text-text-primary">{title || "Carregando..."}</h2>
                <p className="mt-1 truncate text-sm text-text-muted">{patientName || "Paciente"}</p>
              </div>

              <button
                onClick={onClose}
                className="grid h-9 w-9 flex-shrink-0 place-items-center rounded-full border border-white/10 bg-white/[0.04] text-text-muted transition-colors hover:text-text-primary"
                aria-label="Fechar"
              >
                <X size={16} />
              </button>
            </header>

            <div className="relative z-10 flex-1 overflow-y-auto px-6 py-5">
              {loading && (
                <div className="flex items-center justify-center py-12 text-text-muted">
                  <Loader2 size={18} className="animate-spin" />
                </div>
              )}

              {!loading && planType === "nutrition" && (
                <div className="space-y-4">
                  <div className="grid grid-cols-4 gap-2 rounded-3xl border border-white/[0.08] bg-black/20 p-3 text-center">
                    <Metric label="P" value={nutritionTotals.protein ? `${Math.round(nutritionTotals.protein)}g` : "-"} tone="lime" />
                    <Metric label="C" value={nutritionTotals.carbs ? `${Math.round(nutritionTotals.carbs)}g` : "-"} tone="orange" />
                    <Metric label="G" value={nutritionTotals.fat ? `${Math.round(nutritionTotals.fat)}g` : "-"} tone="purple" />
                    <Metric label="KCAL" value={nutritionTotals.kcal ? `${Math.round(nutritionTotals.kcal)}` : "-"} tone="white" />
                  </div>

                  {nutritionMeals.length === 0 ? (
                    <p className="py-8 text-center text-sm text-text-muted">Nenhuma refeição cadastrada.</p>
                  ) : (
                    <div className="grid gap-3 md:grid-cols-2">
                      {nutritionMeals.map((meal, index) => {
                        const totals = mealTotals(meal);
                        return (
                          <section key={`${meal.meal_type}-${index}`} className="rounded-3xl border border-white/[0.08] bg-black/20 p-4">
                            <div className="mb-3 flex items-start justify-between gap-3">
                              <div>
                                <p className="text-base font-extrabold text-text-primary">{meal.meal_type}</p>
                                {meal.time && <p className="mt-0.5 text-xs text-text-muted">{String(meal.time).slice(0, 5)}</p>}
                              </div>
                              <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[10px] font-bold text-text-muted">
                                {totals.kcal ? `${Math.round(totals.kcal)} kcal` : `${meal.foods_json.length} itens`}
                              </span>
                            </div>

                            <ul className="space-y-2">
                              {meal.foods_json.map((food, foodIndex) => {
                                const portion = formatFoodPortion(food);
                                return (
                                  <li key={`${food.name}-${foodIndex}`} className="flex items-center gap-2 text-sm">
                                    <span className="h-1.5 w-1.5 rounded-full bg-brand-primary shadow-[0_0_12px_rgb(var(--color-primary-rgb)/0.55)]" />
                                    <span className="min-w-0 flex-1 truncate text-text-primary">{cleanFoodName(food.name)}</span>
                                    {portion && <span className="text-xs text-text-muted">{portion}</span>}
                                  </li>
                                );
                              })}
                            </ul>

                            {meal.observations && <p className="mt-3 text-xs italic text-text-muted">{meal.observations}</p>}
                          </section>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {!loading && planType === "workout" && (
                <>
                  {workoutExercises.length === 0 ? (
                    <p className="py-8 text-center text-sm text-text-muted">Nenhum exercício cadastrado.</p>
                  ) : (
                    <ul className="space-y-2">
                      {workoutExercises.map((exercise, index) => (
                        <li key={`${exercise.name}-${index}`} className="rounded-2xl border border-white/[0.08] bg-black/20 px-4 py-3">
                          <div className="flex items-center justify-between gap-3">
                            <p className="truncate text-sm font-bold text-text-primary">{exercise.name}</p>
                            <span className="flex-shrink-0 text-xs font-bold text-brand-primary">
                              {exercise.sets}x{exercise.reps}
                            </span>
                          </div>
                          {(exercise.rest_seconds || exercise.notes) && (
                            <p className="mt-1 text-xs text-text-muted">
                              {exercise.rest_seconds && `Descanso: ${exercise.rest_seconds}s`}
                              {exercise.rest_seconds && exercise.notes && " · "}
                              {exercise.notes}
                            </p>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </>
              )}

              {error && <p className="mt-4 rounded-2xl border border-danger/30 bg-danger/10 px-3 py-2 text-xs text-danger">{error}</p>}
              {info && !error && (
                <p className="mt-4 rounded-2xl border border-brand-primary-soft-30 bg-brand-primary-soft-10 px-3 py-2 text-xs text-brand-primary">{info}</p>
              )}
            </div>

            <footer className="relative z-10 flex flex-wrap gap-2 border-t border-white/[0.08] px-6 py-4">
              <button
                onClick={onClose}
                className="min-w-[130px] flex-1 rounded-full border border-white/10 py-2.5 text-xs font-bold text-text-muted transition-colors hover:bg-white/[0.05] hover:text-text-primary"
              >
                Fechar
              </button>
              {planId && planType && (
                <a
                  href={`/api/prescricoes/${planId}/pdf?type=${planType}`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex min-w-[150px] flex-1 items-center justify-center gap-2 rounded-full border border-white/10 py-2.5 text-xs font-bold text-text-primary transition-colors hover:bg-white/[0.05]"
                >
                  <FileText size={13} />
                  Baixar PDF
                </a>
              )}
              {planType === "nutrition" && planId && patientId && (
                <SaveReviewButton planId={planId} patientId={patientId} patientName={patientName} />
              )}
              <button
                onClick={sendWhatsApp}
                disabled={sending || loading}
                className="flex min-w-[180px] flex-1 items-center justify-center gap-2 rounded-full bg-brand-primary py-2.5 text-xs font-bold text-on-primary transition-opacity disabled:opacity-50"
              >
                {sending ? (
                  <>
                    <Loader2 size={13} className="animate-spin" />
                    Enviando...
                  </>
                ) : (
                  <>
                    <MessageCircle size={13} />
                    Enviar no WhatsApp
                  </>
                )}
              </button>
            </footer>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

function Metric({ label, value, tone }: { label: string; value: string; tone: "lime" | "orange" | "purple" | "white" }) {
  const color =
    tone === "lime"
      ? "text-brand-primary"
      : tone === "orange"
        ? "text-orange-300"
        : tone === "purple"
          ? "text-purple-300"
          : "text-text-primary";

  return (
    <div>
      <p className={`text-lg font-extrabold leading-none ${color}`}>{value}</p>
      <p className="mt-1 text-[9px] font-bold uppercase tracking-[0.14em] text-text-muted">{label}</p>
    </div>
  );
}
