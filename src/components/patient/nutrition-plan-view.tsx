"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, ArrowLeftRight, Info, Check, Flame, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Json } from "@/types/database";
import { CompletionToggle } from "@/components/patient/completions/completion-toggle";
import { MealPlateArt, mealPlateToneForType } from "@/components/patient/meal-plate-art";

// ─── Types ────────────────────────────────────────────────────────────────────

type StructuredFood = {
  name: string;
  quantity: number;
  unit: string;
  weight_g: number;
  protein_g: number;
  fat_g: number;
  carbs_g: number;
  calories: number;
  substitutes: StructuredFood[];
};

type LegacyFood = { item: string };

type MealData = {
  id: string;
  meal_type: string;
  time: string | null;
  foods_json: Json;
  sort_order: number;
  observations?: string | null;
};

interface Props {
  plan: {
    id: string;
    title: string;
    valid_from: string;
    valid_until: string | null;
    nutrition_plan_meals: MealData[];
    generated_at?: string | null;
  };
  patientId?: string;
  completedMealIds?: string[];
  source?: "ai" | "specialist";
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function parseFoods(json: Json): { structured: StructuredFood[] | null; legacy: LegacyFood[] | null } {
  if (!Array.isArray(json) || json.length === 0) return { structured: null, legacy: null };
  const first = json[0];
  if (typeof first === "object" && first !== null && "name" in first) {
    return {
      structured: json.map((f: unknown) => {
        const item = f as Record<string, unknown>;
        return {
          name: String(item.name ?? ""),
          quantity: Number(item.quantity ?? 0),
          unit: String(item.unit ?? ""),
          weight_g: Number(item.weight_g ?? 0),
          protein_g: Number(item.protein_g ?? 0),
          fat_g: Number(item.fat_g ?? 0),
          carbs_g: Number(item.carbs_g ?? 0),
          calories: Number(item.calories ?? 0),
          substitutes: Array.isArray(item.substitutes)
            ? (item.substitutes as Record<string, unknown>[]).map(s => ({
                name: String(s.name ?? ""),
                quantity: Number(s.quantity ?? 0),
                unit: String(s.unit ?? ""),
                weight_g: Number(s.weight_g ?? 0),
                protein_g: Number(s.protein_g ?? 0),
                fat_g: Number(s.fat_g ?? 0),
                carbs_g: Number(s.carbs_g ?? 0),
                calories: Number(s.calories ?? 0),
                substitutes: [],
              }))
            : [],
        };
      }),
      legacy: null,
    };
  }
  return {
    structured: null,
    legacy: json.filter((f): f is LegacyFood => typeof f === "object" && f !== null && "item" in f),
  };
}

function mealMacros(foods: StructuredFood[]) {
  return {
    protein: foods.reduce((s, f) => s + f.protein_g, 0),
    fat: foods.reduce((s, f) => s + f.fat_g, 0),
    carbs: foods.reduce((s, f) => s + f.carbs_g, 0),
    calories: foods.reduce((s, f) => s + f.calories, 0),
    weight: foods.reduce((s, f) => s + f.weight_g, 0),
  };
}

function formatAmount(value: number) {
  if (!Number.isFinite(value)) return "0";
  return Number.isInteger(value) ? String(value) : value.toFixed(1).replace(/\.0$/, "");
}

function formatFoodAmount(food: StructuredFood) {
  if (food.quantity > 0) return `${formatAmount(food.quantity)} ${food.unit || "g"}`.trim();
  if (food.weight_g > 0) return `${formatAmount(food.weight_g)} g`;
  return "";
}

function sentenceCase(value: string) {
  const lower = value.toLocaleLowerCase("pt-BR");
  return lower.replace(/^\p{L}/u, (char) => char.toLocaleUpperCase("pt-BR"));
}

function cleanFoodName(raw: string) {
  let value = raw
    .replace(/\s+/g, " ")
    .replace(/\(\s*\d+(?:[,.]\d+)?\s*(?:g|kg|ml|l|un|unidade|unidades)\s*\)\s*$/i, "")
    .trim();

  value = value.replace(/\b(?:gomes\s+da\s+costa|nestle|ninho|piracanjuba|italac|yoki|quaker|mae\s+terra|integralmedica|growth|max\s+titanium|probiótica|probiotica)\b.*$/i, "");
  value = value.replace(/\b(?:caixa|lata|pacote|pote|sache|sachê|garrafa|frasco|embalagem)\s*\d*(?:[,.]\d+)?\s*(?:g|kg|ml|l)?\b.*$/i, "");
  value = value.replace(/\b\d+(?:[,.]\d+)?\s*(?:g|kg|ml|l)\b\s*$/i, "");
  value = value.replace(/\bem azeite de oliva\b/i, "em azeite");

  value = value
    .replace(/\s+de\s*$/i, "")
    .replace(/\s{2,}/g, " ")
    .replace(/\s+([,.;:])/g, "$1")
    .trim();

  return sentenceCase(value || raw);
}

function densityInfo(cal: number, weight: number) {
  if (weight === 0) return null;
  const d = cal / weight;
  if (d < 0.6)  return { label: "Densidade muito baixa", color: "#22D3EE" };
  if (d < 1.5)  return { label: "Densidade baixa", color: "#22C55E" };
  if (d < 4)    return { label: "Densidade moderada", color: "#F59E0B" };
  return { label: "Densidade alta", color: "#EF4444" };
}

const MEAL_TYPE_LABELS: Record<string, string> = {
  breakfast: "Café",
  cafe_da_manha: "Café",
  morning_snack: "Lanche",
  lanche_manha: "Lanche M.",
  lunch: "Almoço",
  almoco: "Almoço",
  afternoon_snack: "Lanche",
  lanche_tarde: "Lanche T.",
  dinner: "Jantar",
  jantar: "Jantar",
  supper: "Ceia",
  ceia: "Ceia",
  pre_workout: "Pré-treino",
  post_workout: "Pós-treino",
  snack: "Lanche",
};

function normalizeMealKey(mealType: string): string {
  return mealType.toLowerCase().replace(/[\s-]/g, "_").replace(/[áàâã]/g, "a").replace(/[éèê]/g, "e").replace(/[íì]/g, "i").replace(/[óòôõ]/g, "o").replace(/[úù]/g, "u").replace(/ç/g, "c");
}

function shortLabel(mealType: string): string {
  return MEAL_TYPE_LABELS[normalizeMealKey(mealType)] ?? mealType;
}

function nextPendingId(meals: MealData[], completed: Set<string>, currentTime: string): string | null {
  const pending = meals.filter((m) => !completed.has(m.id));
  if (pending.length === 0) return null;
  const upcoming = pending.find((m) => (m.time ?? "99:99") >= currentTime);
  return (upcoming ?? pending[0]).id;
}

function timeUntil(target: string | null, currentTime: string): string | null {
  if (!target) return null;
  const [th, tm] = target.split(":").map(Number);
  const [ch, cm] = currentTime.split(":").map(Number);
  let diff = (th * 60 + tm) - (ch * 60 + cm);
  if (diff < 0) diff += 24 * 60;
  if (diff < 1) return "agora";
  if (diff < 60) return `em ${diff}min`;
  const h = Math.floor(diff / 60);
  const m = diff % 60;
  return m === 0 ? `em ${h}h` : `em ${h}h${String(m).padStart(2, "0")}`;
}

type NutritionSubstituteDetail = {
  name: string;
  amount: string;
  calories: number;
  protein: number;
  fat: number;
  carbs: number;
  food: StructuredFood;
};

type NutritionFoodSelection = {
  mealId: string;
  foodIndex: number;
  name: string;
  amount: string;
  calories: number;
  protein: number;
  fat: number;
  carbs: number;
  substitutes: NutritionSubstituteDetail[];
};

function foodSelectionDetail(mealId: string, foodIndex: number, food: StructuredFood): NutritionFoodSelection {
  return {
    mealId,
    foodIndex,
    name: cleanFoodName(food.name),
    amount: formatFoodAmount(food),
    calories: food.calories,
    protein: food.protein_g,
    fat: food.fat_g,
    carbs: food.carbs_g,
    substitutes: food.substitutes.map((sub) => ({
      name: cleanFoodName(sub.name),
      amount: formatFoodAmount(sub),
      calories: sub.calories,
      protein: sub.protein_g,
      fat: sub.fat_g,
      carbs: sub.carbs_g,
      food: sub,
    })),
  };
}

function notifyFoodSelected(detail: NutritionFoodSelection) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent("apexy:nutrition-food-selected", { detail }));
}

// ─── MacroBadge ───────────────────────────────────────────────────────────────

function MacroBadge({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <span
      className="inline-flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded-badge"
      style={{ background: `${color}15`, color }}
    >
      <span className="font-semibold">{value.toFixed(1)}g</span>
      <span className="opacity-70">{label}</span>
    </span>
  );
}

// ─── DonutMini ────────────────────────────────────────────────────────────────

function DonutMini({ protein, fat, carbs, animate = false }: { protein: number; fat: number; carbs: number; animate?: boolean }) {
  const pCal = protein * 4, fCal = fat * 9, cCal = carbs * 4;
  const total = pCal + fCal + cCal;
  if (total === 0) return null;
  const p = (pCal / total) * 100;
  const f = (fCal / total) * 100;
  return (
    <motion.div
      initial={animate ? { scale: 0.7, rotate: -90, opacity: 0 } : false}
      animate={{ scale: 1, rotate: 0, opacity: 1 }}
      transition={{ type: "spring", stiffness: 220, damping: 22, delay: 0.1 }}
      className="relative w-10 h-10 flex-shrink-0"
    >
      <div
        className="w-full h-full rounded-full"
        style={{
          background: `conic-gradient(rgb(var(--color-primary-rgb)) 0% ${p.toFixed(1)}%, #F59E0B ${p.toFixed(1)}% ${(p + f).toFixed(1)}%, #3B82F6 ${(p + f).toFixed(1)}% 100%)`,
        }}
      />
      <div className="absolute inset-[26%] rounded-full bg-app-bg2" />
    </motion.div>
  );
}

// ─── KcalRing — large hero ring ──────────────────────────────────────────────

function KcalRing({ kcal, size = 96 }: { kcal: number; size?: number }) {
  const radius = (size - 10) / 2;
  const circumference = 2 * Math.PI * radius;
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="var(--material-active)"
          strokeWidth={6}
          fill="none"
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="rgb(var(--color-primary-rgb))"
          strokeWidth={6}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: 0 }}
          transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <motion.span
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4, duration: 0.4 }}
          className="font-syne text-lg font-extrabold leading-none text-text-primary numeric"
        >
          {kcal.toFixed(0)}
        </motion.span>
        <span className="text-[9px] text-text-muted mt-0.5 uppercase tracking-wider">kcal</span>
      </div>
    </div>
  );
}

// ─── MealStrip — at-a-glance row of all meals ─────────────────────────────────

function MealStrip({
  meals,
  completed,
  nextId,
  activeId,
  onSelect,
}: {
  meals: MealData[];
  completed: Set<string>;
  nextId: string | null;
  activeId: string | null;
  onSelect: (mealId: string) => void;
}) {
  return (
    <div className="flex items-end gap-2 overflow-x-auto pb-1 -mx-1 px-1">
      {meals.map((meal) => {
        const isDone = completed.has(meal.id);
        const isNext = !isDone && meal.id === nextId;
        const isActive = meal.id === activeId;
        return (
          <a
            key={meal.id}
            href={`#meal-${meal.id}`}
            onClick={(event) => {
              event.preventDefault();
              onSelect(meal.id);
              document.getElementById(`meal-${meal.id}`)?.scrollIntoView({
                behavior: "smooth",
                block: "start",
              });
            }}
            className="group flex flex-shrink-0 flex-col items-center gap-1.5"
            style={{ minWidth: 56 }}
          >
            <motion.div
              initial={false}
              animate={
                isDone
                  ? { scale: [0.85, 1.08, 1] }
                  : isNext
                    ? { scale: [1, 1.04, 1] }
                    : { scale: 1 }
              }
              transition={
                isDone
                  ? { duration: 0.45, ease: [0.16, 1, 0.3, 1] }
                  : isNext
                    ? { duration: 1.6, repeat: Infinity, ease: "easeInOut" }
                    : { duration: 0 }
              }
              className={cn(
                "relative flex h-11 w-11 items-center justify-center rounded-full transition-colors",
                isDone
                  ? "border border-brand-primary/40 bg-brand-primary/15 text-brand-primary"
                  : isActive
                    ? "border border-white/80 bg-[var(--material-control)] text-text-primary shadow-[0_0_0_4px_rgba(255,255,255,0.08)]"
                    : isNext
                      ? "border border-brand-primary/30 bg-[var(--material-control)] text-text-primary shadow-[0_0_0_4px_rgb(var(--color-primary-rgb)/0.08)]"
                    : "border border-[var(--color-border)] bg-[var(--material-control)] text-text-muted group-hover:border-brand-primary/30 group-hover:text-brand-primary"
              )}
            >
              {isDone ? (
                <Check size={18} strokeWidth={2.5} />
              ) : (
                <>
                  <MealPlateArt
                    tone={mealPlateToneForType(meal.meal_type)}
                    compact
                    className="absolute inset-1 opacity-35"
                  />
                  <span className="relative z-10 text-[10px] font-bold tracking-tight">
                    {meal.time?.slice(0, 5) ?? shortLabel(meal.meal_type).slice(0, 3)}
                  </span>
                </>
              )}
              {(isNext || isActive) && (
                <motion.span
                  className={cn(
                    "absolute inset-0 rounded-full border",
                    isActive ? "border-white/40" : "border-brand-primary/40"
                  )}
                  animate={{ scale: [1, 1.35, 1], opacity: [0.7, 0, 0.7] }}
                  transition={{ duration: 2, repeat: Infinity, ease: "easeOut" }}
                />
              )}
            </motion.div>
            <span
              className={cn(
                "truncate max-w-[72px] text-[10px] font-medium tracking-tight",
                isDone ? "text-brand-primary" : isActive || isNext ? "text-text-primary" : "text-text-muted"
              )}
            >
              {shortLabel(meal.meal_type)}
            </span>
          </a>
        );
      })}
    </div>
  );
}

// ─── Hero — dynamic plan summary ──────────────────────────────────────────────

function PlanHeroDynamic({
  title,
  validFrom,
  validUntil,
  source,
  meals,
  completedSet,
  totalKcal,
  totals,
  nextMeal,
  nextEta,
  activeMealId,
  onSelectMeal,
}: {
  title: string;
  validFrom: string;
  validUntil: string | null;
  source: "ai" | "specialist";
  meals: MealData[];
  completedSet: Set<string>;
  totalKcal: number;
  totals: { protein: number; fat: number; carbs: number };
  nextMeal: MealData | null;
  nextEta: string | null;
  activeMealId: string | null;
  onSelectMeal: (mealId: string) => void;
}) {
  const total = meals.length;
  const done = meals.filter((m) => completedSet.has(m.id)).length;
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;
  const nextId = nextMeal?.id ?? null;
  const allDone = total > 0 && done === total;

  return (
    <motion.section
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      className="apex-card relative overflow-hidden p-4 sm:p-5"
    >
      {/* Glow ambient */}
      <div
        className="pointer-events-none absolute -top-24 -right-20 h-56 w-56 rounded-full opacity-[0.18] blur-3xl"
        style={{ background: "rgb(var(--color-primary-rgb))" }}
      />

      <div className="relative grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-6 lg:items-center">
        {/* LEFT — title + progress + meal strip */}
        <div className="space-y-3 min-w-0">
          {/* Badges */}
          <div className="flex items-center gap-2 flex-wrap">
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-badge text-[10px] font-semibold px-2 py-0.5 border",
                source === "ai"
                  ? "bg-brand-primary-soft-10 text-brand-primary border-brand-primary-soft-30"
                  : "bg-brand-orange/10 text-brand-orange border-brand-orange/30"
              )}
            >
              <Sparkles size={10} />
              {source === "ai" ? "Plano IA" : "Plano do especialista"}
            </span>
            {nextEta && nextMeal && !allDone && (
              <motion.span
                initial={{ opacity: 0, x: -4 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.15 }}
                className="inline-flex items-center gap-1 rounded-badge bg-[var(--material-control)] border border-[var(--color-border)] text-[10px] font-semibold px-2 py-0.5 text-text-muted"
              >
                Próx · {shortLabel(nextMeal.meal_type)} {nextEta}
              </motion.span>
            )}
            {allDone && (
              <motion.span
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="inline-flex items-center gap-1 rounded-badge bg-brand-primary/15 border border-brand-primary/30 text-[10px] font-semibold px-2 py-0.5 text-brand-primary"
              >
                <Check size={10} /> Concluído
              </motion.span>
            )}
            <span className="text-[11px] text-text-faint ml-auto whitespace-nowrap">
              Desde {new Date(validFrom).toLocaleDateString("pt-BR")}
              {validUntil && ` · até ${new Date(validUntil).toLocaleDateString("pt-BR")}`}
            </span>
          </div>

          {/* Title — compacto */}
          <div className="flex items-baseline gap-3 flex-wrap">
            <h1 className="font-syne text-lg sm:text-xl font-extrabold text-text-primary leading-tight">
              Plano Nutricional
            </h1>
            <p className="text-sm text-text-muted truncate">{title}</p>
          </div>

          {/* Progress strip */}
          <div className="space-y-1.5">
            <div className="flex items-end justify-between">
              <div className="flex items-center gap-2">
                <Flame size={12} className="text-brand-primary" />
                <p className="font-syne text-[10px] font-semibold tracking-wider uppercase text-text-muted">
                  Progresso de hoje
                </p>
              </div>
              <span className="font-syne text-[12px] font-bold text-text-primary numeric">
                {done}<span className="text-text-muted">/{total}</span>
                <span className="text-text-muted ml-2">{pct}%</span>
              </span>
            </div>
            <div className="h-1.5 bg-[var(--material-active)] rounded-full overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${pct}%` }}
                transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1], delay: 0.2 }}
                className="h-full rounded-full bg-gradient-to-r from-brand-primary to-brand-teal"
              />
            </div>
          </div>

          {/* Meal strip */}
          {meals.length > 0 && (
            <MealStrip
              meals={meals}
              completed={completedSet}
              nextId={nextId}
              activeId={activeMealId}
              onSelect={onSelectMeal}
            />
          )}
        </div>

        {/* RIGHT — ring + macros (compacto vertical em lg, horizontal em mobile) */}
        {totalKcal > 0 && (
          <div className="flex lg:flex-col items-center gap-4 lg:gap-3 lg:min-w-[180px] lg:border-l lg:border-[var(--color-hairline)] lg:pl-6">
            <KcalRing kcal={totalKcal} size={84} />
            <div className="flex-1 lg:w-full space-y-1.5">
              {[
                { label: "P", full: "Proteína", value: totals.protein, color: "var(--color-primary)" },
                { label: "L", full: "Lipídios", value: totals.fat, color: "#F59E0B" },
                { label: "C", full: "Carbs", value: totals.carbs, color: "#3B82F6" },
              ].map(({ label, full, value, color }, idx) => {
                const sum = totals.protein * 4 + totals.fat * 9 + totals.carbs * 4;
                const cal = label === "L" ? value * 9 : value * 4;
                const pctMacro = sum > 0 ? (cal / sum) * 100 : 0;
                return (
                  <div key={label} className="space-y-0.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-[10px] font-semibold text-text-muted">{full}</span>
                      <span className="text-[10px] font-semibold numeric" style={{ color }}>
                        {value.toFixed(0)}g
                      </span>
                    </div>
                    <div className="h-1 bg-[var(--material-active)] rounded-full overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${pctMacro}%` }}
                        transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1], delay: 0.3 + idx * 0.08 }}
                        className="h-full rounded-full"
                        style={{ background: color }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </motion.section>
  );
}

// ─── SubstituteRow ────────────────────────────────────────────────────────────

function SubstituteRow({ sub }: { sub: StructuredFood }) {
  const amount = formatFoodAmount(sub);
  return (
    <div className="flex items-start gap-2.5 py-2 border-t border-[var(--color-hairline)]">
      <div className="w-1 h-1 rounded-full bg-brand-primary-soft-40 mt-2 flex-shrink-0" />
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-xs text-text-primary">
              {amount && <span className="text-text-muted">{amount} &middot; </span>}
              {cleanFoodName(sub.name)}
            </p>
          </div>
          {sub.calories > 0 && (
            <span className="text-[10px] text-text-muted flex-shrink-0">{sub.calories} Kcal</span>
          )}
        </div>
        {(sub.protein_g > 0 || sub.fat_g > 0 || sub.carbs_g > 0) && (
          <div className="flex items-center gap-1.5 mt-1 flex-wrap">
            {sub.protein_g > 0 && <MacroBadge label="P" value={sub.protein_g} color="var(--color-primary)" />}
            {sub.fat_g > 0 && <MacroBadge label="L" value={sub.fat_g} color="#F59E0B" />}
            {sub.carbs_g > 0 && <MacroBadge label="C" value={sub.carbs_g} color="#3B82F6" />}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── FoodItemRow ──────────────────────────────────────────────────────────────

// eslint-disable-next-line @typescript-eslint/no-unused-vars
function FoodItemRowLegacy({ food }: { food: StructuredFood }) {
  const [showSubs, setShowSubs] = useState(false);
  const hasSubs = food.substitutes.length > 0;

  return (
    <div>
      <div className="flex items-start gap-2.5 py-2.5">
        <div className="w-1 h-1 rounded-full bg-brand-primary mt-2 flex-shrink-0" />
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div className="flex-1">
              <p className="text-sm text-text-primary font-medium">
                {food.quantity > 0 && (
                  <span className="text-text-muted font-normal">
                    {food.quantity} {food.unit} ·{" "}
                  </span>
                )}
                {food.name}
                {food.weight_g > 0 && (
                  <span className="text-text-muted font-normal text-xs ml-1">({food.weight_g}g)</span>
                )}
              </p>
              {(food.protein_g > 0 || food.fat_g > 0 || food.carbs_g > 0) && (
                <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                  {food.protein_g > 0 && <MacroBadge label="P" value={food.protein_g} color="var(--color-primary)" />}
                  {food.fat_g > 0 && <MacroBadge label="L" value={food.fat_g} color="#F59E0B" />}
                  {food.carbs_g > 0 && <MacroBadge label="C" value={food.carbs_g} color="#3B82F6" />}
                </div>
              )}
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
              {food.calories > 0 && (
                <span className="text-[11px] text-text-muted">{food.calories} Kcal</span>
              )}
              {hasSubs && (
                <button
                  onClick={() => setShowSubs(!showSubs)}
                  className={cn(
                    "flex items-center gap-1 text-[10px] px-2 py-1 rounded-badge border transition-colors",
                    showSubs
                      ? "bg-brand-primary-soft-10 text-brand-primary border-brand-primary-soft-30"
                      : "text-text-muted border-[var(--color-border)] hover:text-brand-primary"
                  )}
                >
                  <ArrowLeftRight size={9} />
                  {food.substitutes.length}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      <AnimatePresence initial={false}>
        {showSubs && hasSubs && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden"
          >
            <div className="ml-3.5 mb-2 bg-brand-primary-soft-5 border border-brand-primary-soft-10 rounded-lg px-3">
              <p className="text-[10px] font-semibold text-brand-primary uppercase tracking-wider pt-2 pb-1">
                Substitutos disponíveis
              </p>
              {food.substitutes.map((s, i) => (
                <SubstituteRow key={i} sub={s} />
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── MealCard ─────────────────────────────────────────────────────────────────

function FoodItemRowClean({
  food,
  mealId,
  foodIndex,
}: {
  food: StructuredFood;
  mealId: string;
  foodIndex: number;
}) {
  const [open, setOpen] = useState(false);
  const [showSubs, setShowSubs] = useState(false);
  const hasSubs = food.substitutes.length > 0;
  const amount = formatFoodAmount(food);
  const name = cleanFoodName(food.name);
  const hasMetrics = food.protein_g > 0 || food.fat_g > 0 || food.carbs_g > 0 || food.calories > 0;

  function handleSelect() {
    setOpen((value) => !value);
    notifyFoodSelected(foodSelectionDetail(mealId, foodIndex, food));
  }

  return (
    <div>
      <button
        type="button"
        onClick={handleSelect}
        className="group flex w-full items-start gap-2.5 py-2.5 text-left"
      >
        <div className="mt-2 h-1 w-1 flex-shrink-0 rounded-full bg-brand-primary" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-text-primary">
            {amount && <span className="font-normal text-text-muted">{amount} &middot; </span>}
            {name}
          </p>
          {hasSubs && (
            <p className="mt-0.5 inline-flex items-center gap-1 text-[10px] font-semibold text-brand-primary/80">
              <ArrowLeftRight size={10} />
              {food.substitutes.length} substitutos
            </p>
          )}
        </div>
        {hasMetrics && (
          <span className="mt-0.5 text-[10px] text-text-faint opacity-0 transition-opacity group-hover:opacity-100">
            detalhes
          </span>
        )}
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden"
          >
            <div className="mb-2 ml-3.5 rounded-lg border border-[var(--color-border)] bg-[var(--material-control)] px-3 py-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {food.protein_g > 0 && <MacroBadge label="P" value={food.protein_g} color="var(--color-primary)" />}
                {food.fat_g > 0 && <MacroBadge label="L" value={food.fat_g} color="#F59E0B" />}
                {food.carbs_g > 0 && <MacroBadge label="C" value={food.carbs_g} color="#3B82F6" />}
                {food.calories > 0 && (
                  <span className="rounded-badge bg-white/5 px-1.5 py-0.5 text-[10px] font-semibold text-text-muted">
                    {food.calories} Kcal
                  </span>
                )}
              </div>

              {hasSubs && (
                <button
                  type="button"
                  onClick={() => setShowSubs(!showSubs)}
                  className="mt-2 inline-flex min-h-8 items-center gap-1.5 rounded-badge border border-brand-primary-soft-30 bg-brand-primary-soft-10 px-2.5 text-[10px] font-semibold text-brand-primary transition hover:bg-brand-primary-soft-20"
                >
                  <ArrowLeftRight size={11} />
                  {showSubs ? "Ocultar substitutos" : "Ver substitutos"}
                </button>
              )}

              <AnimatePresence initial={false}>
                {showSubs && hasSubs && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                    className="mt-2 overflow-hidden"
                  >
                    <p className="pb-1 pt-1 text-[10px] font-semibold uppercase tracking-wider text-brand-primary">
                      Substitutos disponiveis
                    </p>
                    {food.substitutes.map((sub, index) => (
                      <SubstituteRow key={index} sub={sub} />
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function MealCard({
  meal,
  patientId,
  completed,
  isNext,
  index,
}: {
  meal: MealData;
  patientId?: string;
  completed?: boolean;
  isNext?: boolean;
  index: number;
}) {
  const [showAnalysis, setShowAnalysis] = useState(false);
  const { structured, legacy } = parseFoods(meal.foods_json);
  const macros = structured ? mealMacros(structured) : null;
  const density = macros ? densityInfo(macros.calories, macros.weight) : null;
  const plateTone = mealPlateToneForType(meal.meal_type);

  return (
    <motion.div
      id={`meal-${meal.id}`}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: Math.min(index, 6) * 0.04, ease: [0.16, 1, 0.3, 1] }}
      className={cn(
        "scroll-mt-28 bg-surface rounded-card border overflow-hidden transition-all relative",
        completed
          ? "border-brand-primary/40 bg-brand-primary/[0.03]"
          : isNext
            ? "border-brand-primary/45 shadow-[0_0_0_3px_rgb(var(--color-primary-rgb)/0.08)]"
            : "border-[var(--color-border)]"
      )}
    >
      {isNext && !completed && (
        <motion.span
          aria-hidden
          className="absolute -top-1 -right-1 inline-flex h-2 w-2 rounded-full bg-brand-primary"
          animate={{ scale: [1, 1.6, 1], opacity: [1, 0.4, 1] }}
          transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
        />
      )}

      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-3 border-b border-[var(--color-border)]">
        <motion.span
          className="relative h-11 w-11 shrink-0"
          animate={isNext && !completed ? { rotate: [0, -8, 8, 0] } : { rotate: 0 }}
          transition={{ duration: 2.4, repeat: isNext && !completed ? Infinity : 0, ease: "easeInOut" }}
        >
          <MealPlateArt tone={plateTone} compact className="h-full w-full" />
        </motion.span>
        <div className="flex-1 min-w-0">
          <p
            className={cn(
              "text-sm font-semibold truncate",
              completed ? "text-text-muted line-through" : "text-text-primary"
            )}
          >
            {shortLabel(meal.meal_type)}
          </p>
          {meal.time && (
            <p className="text-xs text-text-muted">{String(meal.time).slice(0, 5)}</p>
          )}
        </div>
        {macros && macros.calories > 0 && (
          <div className="text-right">
            <p className="text-sm font-bold text-text-primary numeric">{macros.calories.toFixed(0)}</p>
            <p className="text-[10px] text-text-muted">Kcal</p>
          </div>
        )}
      </div>

      {patientId && (
        <div className="px-4 pt-3">
          <CompletionToggle
            itemId={meal.id}
            kind="meal"
            initialCompleted={!!completed}
            patientId={patientId}
            size="sm"
          />
        </div>
      )}

      {/* Food items */}
      <div className="px-4 divide-y divide-white/[0.03]">
        {structured ? (
          structured.map((f, i) => <FoodItemRowClean key={i} food={f} mealId={meal.id} foodIndex={i} />)
        ) : legacy && legacy.length > 0 ? (
          legacy.map((f, i) => (
            <div key={i} className="flex items-start gap-2.5 py-2.5">
              <div className="w-1 h-1 rounded-full bg-brand-primary mt-2 flex-shrink-0" />
              <p className="text-sm text-text-muted">{cleanFoodName(f.item)}</p>
            </div>
          ))
        ) : (
          <p className="text-sm text-text-muted py-3">—</p>
        )}
      </div>

      {/* Macro summary + analysis toggle */}
      {macros && macros.calories > 0 && (
        <div className="border-t border-[var(--color-hairline)] px-4 py-3">
          <button
            onClick={() => setShowAnalysis(!showAnalysis)}
            className="w-full flex items-center justify-between"
          >
            <div className="flex items-center gap-3">
              <DonutMini protein={macros.protein} fat={macros.fat} carbs={macros.carbs} animate />
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[11px] text-brand-primary numeric">{macros.protein.toFixed(1)}g P</span>
                <span className="text-[11px] text-[#F59E0B] numeric">{macros.fat.toFixed(1)}g L</span>
                <span className="text-[11px] text-[#3B82F6] numeric">{macros.carbs.toFixed(1)}g C</span>
                {density && (
                  <span
                    className="text-[10px] px-1.5 py-0.5 rounded-badge"
                    style={{ background: `${density.color}15`, color: density.color }}
                  >
                    {density.label}
                  </span>
                )}
              </div>
            </div>
            <div className="flex items-center gap-1 text-[10px] text-text-muted flex-shrink-0 ml-2">
              <Info size={11} />
              <motion.span
                animate={{ rotate: showAnalysis ? 180 : 0 }}
                transition={{ duration: 0.25 }}
                className="inline-flex"
              >
                <ChevronDown size={12} />
              </motion.span>
            </div>
          </button>

          <AnimatePresence initial={false}>
            {showAnalysis && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                className="overflow-hidden"
              >
                <div className="mt-3 pt-3 border-t border-[var(--color-hairline)] space-y-2">
                  {[
                    { label: "Proteínas", value: macros.protein, unit: "g", color: "var(--color-primary)" },
                    { label: "Lipídios", value: macros.fat, unit: "g", color: "#F59E0B" },
                    { label: "Carboidratos", value: macros.carbs, unit: "g", color: "#3B82F6" },
                    { label: "Calorias totais", value: macros.calories, unit: "Kcal", color: "#94A3B8" },
                  ].map(({ label, value, unit, color }) => (
                    <div key={label} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-1.5 h-1.5 rounded-full" style={{ background: color }} />
                        <span className="text-xs text-text-muted">{label}</span>
                      </div>
                      <span className="text-xs font-semibold text-text-primary numeric">
                        {value.toFixed(1)} {unit}
                      </span>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* Observations */}
      {meal.observations && (
        <div className="border-t border-[var(--color-hairline)] px-4 py-3 bg-[var(--material-control)]">
          <p className="text-[10px] font-semibold text-text-muted uppercase tracking-wider mb-1">Observações</p>
          <p className="text-xs text-text-muted leading-relaxed">{meal.observations}</p>
        </div>
      )}
    </motion.div>
  );
}

// ─── Daily totals ─────────────────────────────────────────────────────────────

function DailyTotals({ meals }: { meals: MealData[] }) {
  const [open, setOpen] = useState(false);

  const totals = useMemo(() => {
    const allFoods = meals.flatMap((m) => parseFoods(m.foods_json).structured ?? []);
    return { count: allFoods.length, ...mealMacros(allFoods) };
  }, [meals]);

  if (totals.count === 0) return null;

  const vetTotal = totals.protein * 4 + totals.fat * 9 + totals.carbs * 4;
  const pPct = vetTotal > 0 ? (totals.protein * 4 / vetTotal) * 100 : 0;
  const fPct = vetTotal > 0 ? (totals.fat * 9 / vetTotal) * 100 : 0;
  const cPct = vetTotal > 0 ? (totals.carbs * 4 / vetTotal) * 100 : 0;

  return (
    <div className="bg-surface rounded-card border border-[var(--color-border)] overflow-hidden">
      <button onClick={() => setOpen(!open)} className="w-full flex items-center justify-between px-4 py-3">
        <div>
          <p className="text-sm font-semibold text-text-primary text-left">Totais do dia</p>
          <p className="text-xs text-text-muted mt-0.5 text-left numeric">
            {totals.calories.toFixed(0)} Kcal · {totals.protein.toFixed(1)}g P ·{" "}
            {totals.fat.toFixed(1)}g L · {totals.carbs.toFixed(1)}g C
          </p>
        </div>
        <div className="flex items-center gap-2">
          <DonutMini protein={totals.protein} fat={totals.fat} carbs={totals.carbs} animate />
          <motion.span
            animate={{ rotate: open ? 180 : 0 }}
            transition={{ duration: 0.25 }}
            className="inline-flex"
          >
            <ChevronDown size={14} className="text-text-muted" />
          </motion.span>
        </div>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden"
          >
            <div className="border-t border-[var(--color-hairline)] px-4 py-3 space-y-2.5">
              {[
                { label: "Proteínas", value: totals.protein, pct: pPct, color: "var(--color-primary)" },
                { label: "Lipídios", value: totals.fat, pct: fPct, color: "#F59E0B" },
                { label: "Carboidratos", value: totals.carbs, pct: cPct, color: "#3B82F6" },
              ].map(({ label, value, pct, color }, idx) => (
                <div key={label}>
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-2">
                      <div className="w-1.5 h-1.5 rounded-full" style={{ background: color }} />
                      <span className="text-xs text-text-muted">{label}</span>
                    </div>
                    <span className="text-xs font-semibold text-text-primary numeric">
                      {value.toFixed(1)}g ({pct.toFixed(1)}%)
                    </span>
                  </div>
                  <div className="h-1 bg-[var(--material-active)] rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${pct}%` }}
                      transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1], delay: idx * 0.08 }}
                      className="h-full rounded-full"
                      style={{ background: color }}
                    />
                  </div>
                </div>
              ))}
              <div className="pt-1 border-t border-[var(--color-hairline)] flex items-center justify-between">
                <span className="text-xs text-text-muted">Calorias totais</span>
                <span className="text-sm font-bold text-text-primary numeric">
                  {totals.calories.toFixed(0)} Kcal
                </span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── Main exported component ──────────────────────────────────────────────────

export function NutritionPlanView({
  plan,
  patientId,
  completedMealIds,
  source = "specialist",
}: Props) {
  const meals = useMemo(
    () => [...plan.nutrition_plan_meals].sort((a, b) => a.sort_order - b.sort_order),
    [plan.nutrition_plan_meals]
  );
  const [foodOverrides, setFoodOverrides] = useState<Record<string, StructuredFood[]>>({});
  const visibleMeals = useMemo(
    () =>
      meals.map((meal) =>
        foodOverrides[meal.id]
          ? { ...meal, foods_json: foodOverrides[meal.id] as unknown as Json }
          : meal
      ),
    [meals, foodOverrides]
  );
  const completedSet = useMemo(() => new Set(completedMealIds ?? []), [completedMealIds]);

  useEffect(() => {
    function handleSubstituteApplied(event: Event) {
      const detail = (event as CustomEvent<{ mealId: string; foodIndex: number; food: StructuredFood }>).detail;
      if (!detail?.mealId || detail.foodIndex < 0 || !detail.food) return;

      setFoodOverrides((current) => {
        const originalMeal = meals.find((meal) => meal.id === detail.mealId);
        const originalFoods = originalMeal ? parseFoods(originalMeal.foods_json).structured : null;
        const baseFoods = current[detail.mealId] ?? originalFoods;
        if (!baseFoods || !baseFoods[detail.foodIndex]) return current;

        const nextFoods = baseFoods.slice();
        nextFoods[detail.foodIndex] = {
          ...detail.food,
          substitutes: baseFoods[detail.foodIndex].substitutes,
        };

        return { ...current, [detail.mealId]: nextFoods };
      });
    }

    window.addEventListener("apexy:nutrition-substitute-applied", handleSubstituteApplied);
    return () => window.removeEventListener("apexy:nutrition-substitute-applied", handleSubstituteApplied);
  }, [meals]);

  // Time-aware "next" — initialized client-side; falls back to first pending on SSR
  const [now] = useState(() => {
    const d = new Date();
    return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  });
  const nextId = nextPendingId(visibleMeals, completedSet, now);
  const [selectedMealId, setSelectedMealId] = useState<string | null>(null);
  const activeMealId = selectedMealId ?? nextId;
  const nextMeal = visibleMeals.find((m) => m.id === nextId) ?? null;
  const nextEta = nextMeal ? timeUntil(nextMeal.time, now) : null;

  // Daily totals (planned)
  const allFoods = useMemo(
    () =>
      visibleMeals.flatMap((m) => {
        const { structured } = parseFoods(m.foods_json);
        return structured ?? [];
      }),
    [visibleMeals]
  );
  const totals = useMemo(() => mealMacros(allFoods), [allFoods]);

  return (
    <div className="space-y-4">
      <PlanHeroDynamic
        title={plan.title}
        validFrom={plan.valid_from}
        validUntil={plan.valid_until}
        source={source}
        meals={visibleMeals}
        completedSet={completedSet}
        totalKcal={totals.calories}
        totals={totals}
        nextMeal={nextMeal}
        nextEta={nextEta}
        activeMealId={activeMealId}
        onSelectMeal={setSelectedMealId}
      />

      {source === "ai" && (
        <p className="body-sm text-text-muted bg-[var(--material-card)] border border-[var(--color-border)] rounded-input px-3 py-2">
          Sugestão automatizada baseada no seu perfil. Pra plano montado por nutricionista, conheça o{" "}
          <Link href="/conta/plano" className="text-brand-primary underline">
            Pro
          </Link>
          .
        </p>
      )}

      {/* Meal cards — 2x2 grid em md+ pra ficar mais compacto e equilibrado */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {visibleMeals.map((m, idx) => (
          <MealCard
            key={m.id}
            meal={m}
            patientId={patientId}
            completed={completedSet.has(m.id)}
            isNext={m.id === activeMealId}
            index={idx}
          />
        ))}
      </div>

      {/* Daily totals */}
      <DailyTotals meals={visibleMeals} />
    </div>
  );
}

