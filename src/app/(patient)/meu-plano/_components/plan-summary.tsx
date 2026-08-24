import Link from 'next/link'
import type { ReactNode } from 'react'
import {
  ArrowRight,
  CalendarCheck2,
  CheckCircle2,
  ChevronRight,
  Dumbbell,
  Flame,
  UtensilsCrossed,
} from 'lucide-react'
import type { Json } from '@/types/database'
import { MealPlateArt, mealPlateToneForType } from '@/components/patient/meal-plate-art'

type NutritionPlanLite = {
  id: string
  title: string
  nutrition_plan_meals: {
    id: string
    meal_type: string
    time: string | null
    foods_json: Json
    sort_order: number
  }[]
} | null

type WorkoutPlanLite = {
  id: string
  title: string
  day_of_week: string | null
  workout_plan_exercises: { id: string }[]
}

type FoodItem = {
  name?: string
  protein_g?: number | null
  carbs_g?: number | null
  fat_g?: number | null
  calories?: number | null
}

type MealAction = {
  id: string
  meal_type: string
  label: string
  time: string | null
  foodsSummary: string | null
  macros: { p: number; c: number; g: number; kcal: number } | null
}

interface Props {
  adherence: {
    checkinsThisWeek: number
    trainedThisWeek: number
    completionsThisWeek: number
    totalCheckinsGoal: number
  }
  hasNutritionPlan: boolean
  nutritionPlan: NutritionPlanLite
  workoutPlans: WorkoutPlanLite[]
}

const DAY_ORDER = ['seg', 'ter', 'qua', 'qui', 'sex', 'sab', 'dom'] as const
const DAY_LABEL: Record<string, string> = {
  seg: 'Seg', ter: 'Ter', qua: 'Qua', qui: 'Qui', sex: 'Sex', sab: 'Sáb', dom: 'Dom',
}

const MEAL_LABELS: Record<string, string> = {
  cafe: 'Café',
  cafe_da_manha: 'Café da manhã',
  lanche_manha: 'Lanche manhã',
  almoco: 'Almoço',
  lanche_tarde: 'Lanche tarde',
  jantar: 'Jantar',
  ceia: 'Ceia',
}

function getTodayKey(): string {
  return ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab'][new Date().getDay()]
}

function minutesFromTime(time: string | null): number | null {
  if (!time) return null
  const [h, m] = time.split(':').map(Number)
  if (!Number.isFinite(h) || !Number.isFinite(m)) return null
  return h * 60 + m
}

function foodItemsFromJson(json: Json): FoodItem[] {
  if (!Array.isArray(json)) return []

  const foods: FoodItem[] = []
  for (const raw of json) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) continue
    const item = raw as { [key: string]: Json | undefined }
    foods.push({
      name: typeof item.name === 'string' ? item.name : undefined,
      protein_g: typeof item.protein_g === 'number' ? item.protein_g : null,
      carbs_g: typeof item.carbs_g === 'number' ? item.carbs_g : null,
      fat_g: typeof item.fat_g === 'number' ? item.fat_g : null,
      calories: typeof item.calories === 'number' ? item.calories : null,
    })
  }

  return foods
}

function buildMealAction(meal: NonNullable<NutritionPlanLite>['nutrition_plan_meals'][number]): MealAction {
  const foods = foodItemsFromJson(meal.foods_json)
  const foodsSummary = foods.length > 0 ? foods.map((f) => f.name).filter(Boolean).join(', ') : null
  const macros = foods.length > 0
    ? foods.reduce(
        (acc, f) => ({
          p: acc.p + (f.protein_g ?? 0),
          c: acc.c + (f.carbs_g ?? 0),
          g: acc.g + (f.fat_g ?? 0),
          kcal: acc.kcal + (f.calories ?? 0),
        }),
        { p: 0, c: 0, g: 0, kcal: 0 },
      )
    : null

  return {
    id: meal.id,
    meal_type: meal.meal_type,
    label: MEAL_LABELS[meal.meal_type] ?? meal.meal_type,
    time: meal.time,
    foodsSummary,
    macros,
  }
}

function getNextMeal(meals: NonNullable<NutritionPlanLite>['nutrition_plan_meals']): MealAction | null {
  if (meals.length === 0) return null
  const now = new Date()
  const nowMinutes = now.getHours() * 60 + now.getMinutes()
  const ordered = meals
    .slice()
    .sort((a, b) => {
      const byTime = (minutesFromTime(a.time) ?? 9999) - (minutesFromTime(b.time) ?? 9999)
      return byTime !== 0 ? byTime : (a.sort_order ?? 0) - (b.sort_order ?? 0)
    })

  const next = ordered.find((meal) => {
    const minutes = minutesFromTime(meal.time)
    return minutes != null && minutes >= nowMinutes
  }) ?? ordered[0]

  return buildMealAction(next)
}

export function PlanSummary({ adherence, hasNutritionPlan, nutritionPlan, workoutPlans }: Props) {
  const { checkinsThisWeek, trainedThisWeek, completionsThisWeek, totalCheckinsGoal } = adherence
  const checkinPct = Math.min(1, checkinsThisWeek / totalCheckinsGoal)

  const todayKey = getTodayKey()
  const todayWorkout = workoutPlans.find((p) => p.day_of_week === todayKey) ?? null
  const nextMeal = getNextMeal(nutritionPlan?.nutrition_plan_meals ?? [])

  const upcomingMeals = (nutritionPlan?.nutrition_plan_meals ?? [])
    .filter((m) => m.time)
    .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
    .slice(0, 3)

  return (
    <div className="space-y-5">
      <section className="space-y-3">
        <div>
          <p className="font-syne text-[10px] font-bold tracking-[0.14em] uppercase text-brand-primary">
            Sua próxima ação
          </p>
          <h2 className="mt-1 font-syne text-xl font-extrabold text-text-primary">
            Execute o que move seu plano hoje.
          </h2>
        </div>
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          <PrimaryMealAction meal={nextMeal} hasPlan={hasNutritionPlan} />
          <PrimaryWorkoutAction workout={todayWorkout} hasWorkoutPlan={workoutPlans.length > 0} />
        </div>
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_300px] gap-4 items-start">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <DietPreviewCard meals={upcomingMeals} hasPlan={hasNutritionPlan} />
          <TrainingPreviewCard plans={workoutPlans} todayKey={todayKey} />
        </div>

        <aside className="space-y-4 xl:sticky xl:top-24">
          <AdherenceCard
            checkinPct={checkinPct}
            checkinsThisWeek={checkinsThisWeek}
            totalCheckinsGoal={totalCheckinsGoal}
            trainedThisWeek={trainedThisWeek}
            completionsThisWeek={completionsThisWeek}
          />

          <NextStepsCard
            hasNutritionPlan={hasNutritionPlan}
            hasWorkoutPlan={workoutPlans.length > 0}
            checkinsThisWeek={checkinsThisWeek}
            totalCheckinsGoal={totalCheckinsGoal}
            todayWorkout={todayWorkout}
          />
        </aside>
      </div>
    </div>
  )
}

function PrimaryMealAction({ meal, hasPlan }: { meal: MealAction | null; hasPlan: boolean }) {
  if (!hasPlan) {
    return (
      <PrimaryActionShell
        icon={<UtensilsCrossed size={18} />}
        eyebrow="Refeição"
        title="Plano alimentar pendente"
        detail="Assim que seu plano entrar, a próxima refeição aparece aqui com botão direto de registro."
        href="/meu-plano?generate=starter"
        cta="Gerar dieta + treino agora"
        tone="primary"
      />
    )
  }

  if (!meal) {
    return (
      <PrimaryActionShell
        icon={<UtensilsCrossed size={18} />}
        eyebrow="Refeição"
        title="Sem refeições programadas"
        detail="Confira a aba Dieta para revisar o plano completo."
        href="/meu-plano?tab=dieta"
        cta="Abrir dieta"
        tone="primary"
      />
    )
  }

  return (
    <article className="relative overflow-hidden rounded-cardLg border border-brand-primary/30 bg-[linear-gradient(145deg,rgba(212,245,106,0.12),rgba(255,255,255,0.035))] p-5">
      <div className="absolute -right-12 -top-12 h-36 w-36 rounded-full bg-brand-primary/15 blur-3xl" />
      <MealPlateArt
        tone={mealPlateToneForType(meal.meal_type)}
        className="pointer-events-none absolute right-3 top-16 h-24 w-24 opacity-95 sm:right-5 sm:top-14 sm:h-28 sm:w-28"
      />
      <div className="relative z-10 flex items-start justify-between gap-4">
        <div className="min-w-0 pr-24 sm:pr-32">
          <p className="inline-flex items-center gap-2 font-syne text-[10px] font-bold uppercase tracking-[0.14em] text-brand-primary">
            <UtensilsCrossed size={14} /> Próxima refeição
          </p>
          <h3 className="mt-2 font-syne text-2xl font-extrabold text-text-primary">{meal.label}</h3>
          {meal.foodsSummary && (
            <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-text-muted">{meal.foodsSummary}</p>
          )}
        </div>
        {meal.time && (
          <span className="shrink-0 rounded-full border border-white/10 bg-black/20 px-3 py-1 font-mono text-[11px] text-text-muted">
            {meal.time}
          </span>
        )}
      </div>

      {meal.macros && (
        <div className="relative z-10 mt-4 grid grid-cols-4 gap-2 text-center">
          {[
            { label: 'P', value: Math.round(meal.macros.p) },
            { label: 'C', value: Math.round(meal.macros.c) },
            { label: 'G', value: Math.round(meal.macros.g) },
            { label: 'kcal', value: Math.round(meal.macros.kcal) },
          ].map((m) => (
            <div key={m.label} className="rounded-2xl border border-white/10 bg-black/20 px-2 py-2">
              <div className="font-syne text-base font-extrabold text-text-primary">{m.value}</div>
              <div className="text-[9px] uppercase tracking-[0.08em] text-text-faint">{m.label}</div>
            </div>
          ))}
        </div>
      )}

      <div className="relative z-10 mt-4 flex flex-col gap-2 sm:flex-row">
        <Link
          href="/nutricao/foto"
          className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-2xl bg-brand-primary px-4 py-2 font-syne text-sm font-black text-on-primary transition hover:opacity-90"
        >
          Registrar {meal.label}
          <ArrowRight size={15} />
        </Link>
        <Link
          href="/meu-plano?tab=dieta"
          className="inline-flex min-h-11 items-center justify-center rounded-2xl border border-white/10 bg-black/20 px-4 py-2 font-syne text-xs font-bold text-text-muted transition hover:text-text-primary"
        >
          Ver dieta
        </Link>
      </div>
    </article>
  )
}

function PrimaryWorkoutAction({ workout, hasWorkoutPlan }: { workout: WorkoutPlanLite | null; hasWorkoutPlan: boolean }) {
  if (!hasWorkoutPlan) {
    return (
      <PrimaryActionShell
        icon={<Dumbbell size={18} />}
        eyebrow="Treino"
        title="Treino ainda não cadastrado"
        detail="Quando o treino entrar, ele vira ação principal do dia."
        href="/meu-plano?generate=starter"
        cta="Gerar dieta + treino agora"
        tone="teal"
      />
    )
  }

  if (!workout) {
    return (
      <PrimaryActionShell
        icon={<CheckCircle2 size={18} />}
        eyebrow="Treino"
        title="Descanso ativo hoje"
        detail="Use o dia para recuperar, caminhar leve e manter a dieta alinhada."
        href="/meu-plano?tab=treino"
        cta="Ver divisão"
        tone="teal"
      />
    )
  }

  return (
    <PrimaryActionShell
      icon={<Dumbbell size={18} />}
      eyebrow="Treino de hoje"
      title={workout.title}
      detail={`${workout.workout_plan_exercises.length} exercícios planejados para a sessão.`}
      href="/treino"
      cta="Iniciar treino"
      tone="teal"
    />
  )
}

function PrimaryActionShell({
  icon,
  eyebrow,
  title,
  detail,
  href,
  cta,
  tone,
}: {
  icon: ReactNode
  eyebrow: string
  title: string
  detail: string
  href: string
  cta: string
  tone: 'primary' | 'teal'
}) {
  const accent = tone === 'primary' ? 'text-brand-primary bg-brand-primary/12 border-brand-primary/25' : 'text-brand-teal bg-brand-teal/12 border-brand-teal/25'
  const button = tone === 'primary' ? 'bg-brand-primary text-on-primary' : 'bg-brand-teal text-black'

  return (
    <article className="rounded-cardLg border border-border-subtle bg-app-bg2 p-5">
      <p className={`inline-flex h-9 items-center gap-2 rounded-2xl border px-3 font-syne text-[10px] font-bold uppercase tracking-[0.14em] ${accent}`}>
        {icon}
        {eyebrow}
      </p>
      <h3 className="mt-4 font-syne text-2xl font-extrabold leading-tight text-text-primary">{title}</h3>
      <p className="mt-2 text-sm leading-relaxed text-text-muted">{detail}</p>
      <Link
        href={href}
        className={`mt-5 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-2xl px-4 py-2 font-syne text-sm font-black transition hover:opacity-90 ${button}`}
      >
        {cta}
        <ArrowRight size={15} />
      </Link>
    </article>
  )
}

function AdherenceCard({
  checkinPct, checkinsThisWeek, totalCheckinsGoal, trainedThisWeek, completionsThisWeek,
}: {
  checkinPct: number
  checkinsThisWeek: number
  totalCheckinsGoal: number
  trainedThisWeek: number
  completionsThisWeek: number
}) {
  const pct = Math.round(checkinPct * 100)

  return (
    <div className="rounded-cardLg border border-border-subtle bg-app-bg2 p-4">
      <div className="mb-4">
        <p className="font-syne text-[10px] tracking-[0.14em] uppercase text-text-muted">Sua adesão</p>
        <p className="mt-1 font-syne text-base font-bold text-text-primary">Últimos 7 dias</p>
      </div>

      <div className="flex items-center gap-4">
        <AdherenceRing pct={pct} />
        <div className="min-w-0 flex-1 space-y-2">
          <CompactMetric icon={<CalendarCheck2 size={14} />} label="Check-ins" value={`${checkinsThisWeek}/${totalCheckinsGoal}`} />
          <CompactMetric icon={<Dumbbell size={14} />} label="Treinos feitos" value={`${completionsThisWeek}`} />
          <CompactMetric icon={<Flame size={14} />} label="Dias treinou" value={`${trainedThisWeek}`} />
        </div>
      </div>
    </div>
  )
}

function AdherenceRing({ pct }: { pct: number }) {
  const radius = 34
  const circumference = 2 * Math.PI * radius
  const offset = circumference - (pct / 100) * circumference

  return (
    <div className="relative h-[92px] w-[92px] shrink-0">
      <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
        <circle cx="50" cy="50" r={radius} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="8" />
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke="rgb(212 245 106)"
          strokeLinecap="round"
          strokeWidth="8"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-syne text-2xl font-black leading-none text-brand-primary numeric">{pct}%</span>
        <span className="mt-1 text-[8px] font-bold uppercase tracking-[0.12em] text-text-faint">semana</span>
      </div>
    </div>
  )
}

function CompactMetric({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.035] px-3 py-2">
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-brand-primary/10 text-brand-primary">
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[10px] text-text-muted">{label}</p>
        <p className="font-syne text-sm font-extrabold leading-none text-text-primary numeric">{value}</p>
      </div>
    </div>
  )
}

function NextStepsCard({
  hasNutritionPlan, hasWorkoutPlan, checkinsThisWeek, totalCheckinsGoal, todayWorkout,
}: {
  hasNutritionPlan: boolean
  hasWorkoutPlan: boolean
  checkinsThisWeek: number
  totalCheckinsGoal: number
  todayWorkout: WorkoutPlanLite | null
}) {
  const steps: { label: string; href: string; done?: boolean; icon: ReactNode }[] = []

  if (!hasNutritionPlan) {
    steps.push({
      label: 'Plano alimentar pendente',
      href: '/suporte',
      icon: <UtensilsCrossed size={15} className="text-brand-orange" />,
    })
  } else {
    steps.push({
      label: 'Conferir dieta do dia',
      href: '/meu-plano?tab=dieta',
      icon: <UtensilsCrossed size={15} className="text-brand-primary" />,
    })
  }

  if (!hasWorkoutPlan) {
    steps.push({
      label: 'Treino pendente',
      href: '/suporte',
      icon: <Dumbbell size={15} className="text-brand-orange" />,
    })
  } else if (todayWorkout) {
    steps.push({
      label: `Treino de hoje: ${todayWorkout.title}`,
      href: '/meu-plano?tab=treino',
      icon: <Dumbbell size={15} className="text-brand-primary" />,
    })
  } else {
    steps.push({
      label: 'Descanso ativo hoje',
      href: '/meu-plano?tab=treino',
      done: true,
      icon: <CheckCircle2 size={15} className="text-brand-teal" />,
    })
  }

  const checkinsDone = checkinsThisWeek >= totalCheckinsGoal
  steps.push({
    label: checkinsDone
      ? 'Check-ins em dia'
      : `${totalCheckinsGoal - checkinsThisWeek} check-ins restantes`,
    href: '/hoje#checkin',
    done: checkinsDone,
    icon: <Flame size={15} className={checkinsDone ? 'text-brand-teal' : 'text-brand-orange'} />,
  })

  return (
    <div className="rounded-cardLg border border-border-subtle bg-app-bg2 p-4">
      <div>
        <p className="font-syne text-[10px] tracking-[0.14em] uppercase text-text-muted">Foco da semana</p>
        <p className="mt-1 text-xs text-text-muted">Lembretes secundários para manter o plano andando.</p>
      </div>
      <ul className="mt-4 space-y-2">
        {steps.map((s, i) => (
          <li key={i}>
            <Link
              href={s.href}
              className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.035] px-3 py-2.5 transition-colors hover:border-white/20"
            >
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-border-subtle bg-app-bg2">
                {s.icon}
              </div>
              <span className="flex-1 text-xs font-semibold leading-tight text-text-primary">{s.label}</span>
              <ChevronRight size={14} className="shrink-0 text-text-muted" />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}

function DietPreviewCard({
  meals, hasPlan,
}: {
  meals: NonNullable<NutritionPlanLite>['nutrition_plan_meals']
  hasPlan: boolean
}) {
  return (
    <div className="bg-app-bg2 border border-border-subtle rounded-cardLg p-5 space-y-3">
      <div className="flex items-baseline justify-between">
        <p className="font-syne font-bold text-base text-text-primary">Sua dieta hoje</p>
        <Link href="/meu-plano?tab=dieta" className="text-[11px] text-brand-primary hover:underline inline-flex items-center gap-0.5">
          Ver tudo <ChevronRight size={12} />
        </Link>
      </div>
      {!hasPlan ? (
        <p className="text-xs text-text-muted">Nenhum plano ativo ainda.</p>
      ) : meals.length === 0 ? (
        <p className="text-xs text-text-muted">Plano cadastrado mas sem refeições com horário.</p>
      ) : (
        <ul className="space-y-2">
          {meals.map((m) => (
            <li key={m.id} className="flex items-center gap-3 bg-app-bg3 border border-border-subtle rounded-card p-3">
              <span className="font-syne text-[10px] tracking-wider text-text-muted min-w-[42px]">
                {m.time ?? '—'}
              </span>
              <MealPlateArt tone={mealPlateToneForType(m.meal_type)} compact className="h-9 w-9" />
              <div className="flex-1 min-w-0">
                <p className="font-syne font-bold text-sm text-text-primary capitalize leading-tight">
                  {MEAL_LABELS[m.meal_type] ?? m.meal_type}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function TrainingPreviewCard({
  plans, todayKey,
}: {
  plans: WorkoutPlanLite[]
  todayKey: string
}) {
  return (
    <div className="bg-app-bg2 border border-border-subtle rounded-cardLg p-5 space-y-3">
      <div className="flex items-baseline justify-between">
        <p className="font-syne font-bold text-base text-text-primary">Divisão semanal</p>
        <Link href="/meu-plano?tab=treino" className="text-[11px] text-brand-primary hover:underline inline-flex items-center gap-0.5">
          Ver tudo <ChevronRight size={12} />
        </Link>
      </div>
      {plans.length === 0 ? (
        <p className="text-xs text-text-muted">Nenhum plano de treino ainda.</p>
      ) : (
        <ul className="space-y-1.5">
          {DAY_ORDER.map((d) => {
            const p = plans.find((pl) => pl.day_of_week === d)
            const isToday = d === todayKey
            return (
              <li
                key={d}
                className={`flex items-center gap-3 rounded-card p-2.5 border ${
                  isToday ? 'bg-brand-primary/5 border-brand-primary/30' : 'bg-app-bg3 border-border-subtle'
                }`}
              >
                <span className={`font-syne text-[10px] font-bold tracking-wider uppercase min-w-[32px] ${
                  isToday ? 'text-brand-primary' : 'text-text-muted'
                }`}>
                  {DAY_LABEL[d]}
                </span>
                <span className="flex-1 text-xs text-text-primary truncate">
                  {p ? p.title : <span className="text-text-muted">Descanso</span>}
                </span>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
