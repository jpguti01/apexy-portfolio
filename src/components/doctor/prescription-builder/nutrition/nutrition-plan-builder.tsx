"use client";

import { useEffect, useState, useTransition } from "react";
import { Plus } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { LibraryProvider } from "@/lib/prescription-builder/library-provider";
import { PlanConfigCard } from "../shared/plan-config-card";
import { PatientHistoryBanner } from "../shared/patient-history-banner";
import { TemplatesDropdown } from "../shared/templates-dropdown";
import { MealCard, type Meal } from "./meal-card";
import { MealAnalysis, computeMacros } from "./meal-analysis";
import { PlanGoalsRail } from "./plan-goals-rail";
import { newFood, uid, type Food } from "./types";
import { NUTRITION_TITLE_TEMPLATES, MEAL_TYPES } from "./catalogs";
import type { Tables } from "@/types/database";

type MealTemplate = Tables<"meal_templates">;

interface Patient { id: string; profiles: { name: string } | { name: string }[] | null }

interface Props {
  doctorId: string | null;
  patients: Patient[];
  preselectedPatientId?: string;
  /** Top N nomes de alimentos usados pelo doctor — passado pro FoodSearchInput
   *  pra mostrar "Usados recentemente" quando o input está vazio. Lowercase. */
  recentFoodNames?: string[];
}

const toNum = (s: string) => { const v = parseFloat(s); return isNaN(v) ? 0 : v; };

function newMeal(type = "Café da manhã", time = "07:00"): Meal {
  return { _id: uid(), type, time, foods: [], obs: "", showAnalysis: false, showObservations: false };
}

function nextMealTime(prev: string | undefined): string {
  if (!prev) return "12:00";
  const [h, m] = prev.split(":").map(Number);
  return `${String((h + 3) % 24).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

function nextMealType(meals: Meal[]): string {
  return MEAL_TYPES.find((t) => !meals.some((m) => m.type === t)) ?? "Lanche da tarde";
}

function serializeFoodForDb(f: Food) {
  return {
    name: f.name,
    quantity: toNum(f.qty),
    unit: f.unit,
    weight_g: toNum(f.weight),
    protein_g: toNum(f.protein),
    fat_g: toNum(f.fat),
    carbs_g: toNum(f.carbs),
    calories: toNum(f.calories),
    // Snapshot library pra preservar auto-recálculo proporcional ao reabrir o plano
    base_weight_g: toNum(f.baseWeight),
    base_protein_g: toNum(f.baseProtein),
    base_fat_g: toNum(f.baseFat),
    base_carbs_g: toNum(f.baseCarbs),
    base_calories: toNum(f.baseCalories),
    base_fiber_g: toNum(f.baseFiber),
    base_sodium_mg: toNum(f.baseSodium),
    image_url: f.imageUrl,
    brand: f.brand,
    category: f.category,
    sourced_from_library: f.sourcedFromLibrary,
  };
}

/** Deserializa um food persistido em foods_json, restaurando base* quando presentes. */
function deserializeFoodFromDb(rawF: Record<string, unknown>): Partial<Food> {
  const num = (v: unknown) => v != null && v !== "" ? String(v) : "";
  return {
    name: String(rawF.name ?? ""),
    qty: rawF.quantity != null ? String(rawF.quantity) : "1",
    unit: String(rawF.unit ?? "Unidade(s)"),
    weight: num(rawF.weight_g),
    protein: num(rawF.protein_g),
    fat: num(rawF.fat_g),
    carbs: num(rawF.carbs_g),
    calories: num(rawF.calories),
    baseWeight: num(rawF.base_weight_g),
    baseProtein: num(rawF.base_protein_g),
    baseFat: num(rawF.base_fat_g),
    baseCarbs: num(rawF.base_carbs_g),
    baseCalories: num(rawF.base_calories),
    baseFiber: num(rawF.base_fiber_g),
    baseSodium: num(rawF.base_sodium_mg),
    imageUrl: rawF.image_url as string | null ?? null,
    brand: rawF.brand as string | null ?? null,
    category: rawF.category as string | null ?? null,
    sourcedFromLibrary: rawF.sourced_from_library !== false && Number(rawF.base_weight_g) > 0,
    expanded: false,
  };
}

export function NutritionPlanBuilder(props: Props) {
  return (
    <LibraryProvider kind="nutrition">
      <NutritionPlanBuilderInner {...props} />
    </LibraryProvider>
  );
}

function NutritionPlanBuilderInner({ doctorId, patients, preselectedPatientId, recentFoodNames }: Props) {
  const [isPending, startTransition] = useTransition();
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const searchParams = useSearchParams();
  const importPlanId = searchParams?.get("import") ?? null;

  const [patientId, setPatientId] = useState(preselectedPatientId ?? "");
  const [sourcePlanId, setSourcePlanId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [validFrom, setValidFrom] = useState(new Date().toISOString().split("T")[0]);
  const [validUntil, setValidUntil] = useState<string | null>(() => {
    const d = new Date();
    d.setDate(d.getDate() + 30);
    return d.toISOString().split("T")[0];
  });

  const [meals, setMeals] = useState<Meal[]>([
    newMeal("Café da manhã", "07:00"),
    newMeal("Almoço", "12:00"),
    newMeal("Jantar", "19:00"),
  ]);
  const [showTotal, setShowTotal] = useState(false);
  const [targets, setTargets] = useState({ kcal: "", protein: "", carbs: "", fat: "" });

  const allFoods = meals.flatMap((m) => m.foods);
  const totalMacros = computeMacros(allFoods);

  function addMeal() {
    const last = meals[meals.length - 1];
    setMeals((prev) => [...prev, newMeal(nextMealType(prev), nextMealTime(last?.time))]);
  }

  function updateMeal(i: number, m: Meal) {
    setMeals((prev) => prev.map((x, idx) => (idx === i ? m : x)));
  }

  function removeMeal(i: number) {
    setMeals((prev) => prev.filter((_, idx) => idx !== i));
  }

  function duplicateMeal(i: number) {
    const original = meals[i];
    const dup: Meal = {
      ...original,
      _id: uid(),
      time: nextMealTime(original.time),
      foods: original.foods.map((f) => ({ ...f, _id: uid() })),
    };
    setMeals((prev) => [...prev.slice(0, i + 1), dup, ...prev.slice(i + 1)]);
  }

  function importFromTemplate(template: MealTemplate) {
    const payload = template.payload as { time?: string; foods_json?: Array<Record<string, unknown>>; observations?: string };
    const last = meals[meals.length - 1];
    const time = payload.time ?? nextMealTime(last?.time);

    const foods: Food[] = (payload.foods_json ?? []).map((rawF) => newFood(deserializeFoodFromDb(rawF)));

    setMeals((prev) => [...prev, {
      _id: uid(),
      type: template.meal_type,
      time,
      foods,
      obs: payload.observations ?? "",
      showAnalysis: false,
      showObservations: false,
    }]);
  }

  async function importLastPlan(planId: string) {
    const supabase = createClient();
    setSourcePlanId(planId);
    const { data: priorMeals } = await supabase
      .from("nutrition_plan_meals")
      .select("meal_type, time, foods_json, observations")
      .eq("plan_id", planId)
      .order("sort_order", { ascending: true });
    if (!priorMeals) return;

    const imported: Meal[] = priorMeals.map((m) => {
      const foodsJson = Array.isArray(m.foods_json) ? (m.foods_json as Array<Record<string, unknown>>) : [];
      const foods: Food[] = foodsJson.map((rawF) => newFood(deserializeFoodFromDb(rawF)));
      return {
        _id: uid(),
        type: m.meal_type,
        time: String(m.time ?? "12:00").slice(0, 5),
        foods,
        obs: m.observations ?? "",
        showAnalysis: false,
        showObservations: false,
      };
    });

    setMeals(imported);
    setTitle((t) => (t ? `${t} — clone` : "Plano importado — clone"));
  }

  // Auto-import quando vindo do botão "Editar plano" (?import=PLAN_ID).
  // Cria uma cópia editável do plano ativo — ao salvar, gera plano novo
  // e mantém o antigo no histórico (clínico-friendly, preserva auditoria).
  useEffect(() => {
    if (importPlanId) {
      importLastPlan(importPlanId);
    }

  }, [importPlanId]);

  function saveAsTemplate(meal: Meal) {
    const name = window.prompt("Nome do template:", meal.type);
    if (!name?.trim()) return;
    if (!doctorId) { setSaveError("Cadastro de especialista não encontrado."); return; }
    const supabase = createClient();
    const payload = {
      time: meal.time,
      foods_json: meal.foods.map(serializeFoodForDb),
      observations: meal.obs || null,
    };
    supabase.from("meal_templates").insert({
      doctor_id: doctorId,
      name: name.trim(),
      meal_type: meal.type,
      payload,
    }).then(({ error }) => {
      if (error) setSaveError(`Não foi possível salvar template: ${error.message}`);
      else { setSaved(true); setTimeout(() => setSaved(false), 2000); }
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!doctorId) { setSaveError("Cadastro de especialista não encontrado."); return; }
    if (!patientId) { setSaveError("Selecione um paciente antes de salvar o plano."); return; }
    if (!title.trim()) { setSaveError("Dê um título ao plano."); return; }

    const supabase = createClient();
    setSaveError(null);

    startTransition(async () => {
      const { data: plan, error: planError } = await supabase
        .from("nutrition_plans")
        .insert({ doctor_id: doctorId, patient_id: patientId, title, valid_from: validFrom, valid_until: validUntil })
        .select("id").single();

      if (planError || !plan) { setSaveError("Não foi possível salvar o plano."); return; }

      const mealRows = meals.map((m, i) => ({
        plan_id: plan.id,
        meal_type: m.type,
        time: m.time,
        sort_order: i,
        observations: m.obs || null,
        foods_json: m.foods.map(serializeFoodForDb),
      }));

      const { error: mealsError } = await supabase.from("nutrition_plan_meals").insert(mealRows);

      if (mealsError) {
        setSaveError("Plano criado, mas refeições falharam. Tente novamente.");
        return;
      }

      try {
        const res = await fetch("/api/prescricoes/plan-event", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            kind: "nutrition",
            plan_id: plan.id,
            change_type: sourcePlanId ? "updated" : "created",
            source_plan_id: sourcePlanId,
          }),
        });
        if (!res.ok) console.warn("[nutrition-plan-builder] plan notification failed", await res.text());
      } catch (err) {
        console.warn("[nutrition-plan-builder] plan notification failed", err);
      }

      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
      setSourcePlanId(null);
      setTitle("");
      setMeals([
        newMeal("Café da manhã", "07:00"),
        newMeal("Almoço", "12:00"),
        newMeal("Jantar", "19:00"),
      ]);
    });
  }

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-6">
     <div className="space-y-4 min-w-0">
      <PlanConfigCard
        kind="nutrition"
        patients={patients}
        preselectedPatientId={preselectedPatientId}
        titleTemplates={NUTRITION_TITLE_TEMPLATES}
        patientId={patientId}
        title={title}
        validFrom={validFrom}
        validUntil={validUntil}
        defaultDays={30}
        onChange={(v) => {
          setPatientId(v.patientId);
          setTitle(v.title);
          setValidFrom(v.validFrom);
          setValidUntil(v.validUntil);
        }}
      />

      {patientId && (
        <PatientHistoryBanner patientId={patientId} kind="nutrition" onImport={importLastPlan} />
      )}

      {importPlanId && (
        <div className="bg-brand-primary-soft-10 border border-brand-primary-soft-30 rounded-card p-3 text-xs text-text-primary">
          Editando cópia do plano anterior. Ao salvar, será criado um plano novo — o antigo fica no histórico.
        </div>
      )}

      {meals.map((m, i) => (
        <MealCard
          key={m._id}
          meal={m}
          onChange={(updated) => updateMeal(i, updated)}
          onRemove={() => removeMeal(i)}
          onDuplicate={() => duplicateMeal(i)}
          onSaveAsTemplate={() => saveAsTemplate(m)}
          canRemove={meals.length > 1}
          recentFoodNames={recentFoodNames}
        />
      ))}

      <button
        type="button"
        onClick={addMeal}
        className="w-full flex items-center justify-center gap-2 py-3 border border-dashed border-[var(--color-border-mid)] rounded-card text-sm text-text-muted hover:text-brand-primary hover:border-brand-primary-soft-30 transition-colors"
      >
        <Plus size={14} /> Adicionar refeição
      </button>

      <TemplatesDropdown
        kind="nutrition"
        doctorId={doctorId}
        onPick={(t) => importFromTemplate(t as MealTemplate)}
      />

      {allFoods.length > 0 && (
        <div className="bg-surface rounded-card border border-[var(--color-border)] p-4">
          <button type="button" onClick={() => setShowTotal(!showTotal)} className="w-full flex items-center justify-between">
            <div className="text-left">
              <p className="text-sm font-semibold text-text-primary">Totais do plano</p>
              <p className="text-xs text-text-muted mt-0.5">
                {totalMacros.calories.toFixed(0)} Kcal · {totalMacros.protein.toFixed(1)}g prot · {totalMacros.fat.toFixed(1)}g lip · {totalMacros.carbs.toFixed(1)}g carb
              </p>
            </div>
            <span className="text-text-muted">{showTotal ? "▲" : "▼"}</span>
          </button>
          {showTotal && (
            <div className="mt-4">
              <MealAnalysis foods={allFoods} />
            </div>
          )}
        </div>
      )}

      {saveError && (
        <p className="text-xs text-danger bg-danger/10 border border-danger/30 rounded-input px-3 py-2">{saveError}</p>
      )}

      <button
        type="submit"
        disabled={isPending || saved}
        className="w-full py-2.5 bg-brand-primary text-on-primary text-sm font-medium rounded-input disabled:opacity-60"
      >
        {saved ? "Plano salvo ✓" : isPending ? "Salvando..." : "Criar plano nutricional"}
      </button>
     </div>

     {/* Right rail: targets + Apex Clínico CTA */}
     <PlanGoalsRail
        current={{
          calories: totalMacros.calories,
          protein: totalMacros.protein,
          carbs: totalMacros.carbs,
          fat: totalMacros.fat,
        }}
        targets={targets}
        onChange={setTargets}
     />
    </form>
  );
}
