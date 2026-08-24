'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { AnimatePresence, LayoutGroup, motion } from 'framer-motion'
import {
  ArrowRight,
  CheckCircle2,
  Dumbbell,
  FileText,
  Loader2,
  PencilLine,
  Plus,
  Sparkles,
  Utensils,
} from 'lucide-react'
import { useTranslations } from 'next-intl'
import { AlertsBanner, type AlertItem } from '@/components/patient/alerts-banner'
import { DayTypeSwitcher, type DayTargets, type DayType } from '@/components/patient/day-type-switcher'
import { HydrationTracker } from '@/components/patient/hydration-tracker'
import { NutritionPlanView } from '@/components/patient/nutrition-plan-view'
import { ShoppingListGrid, type ShoppingCategory } from '@/components/patient/shopping-list-grid'
import { WorkoutPlans } from '@/components/patient/workout-plans'
import { slideX, springLayout, tapScale } from '@/lib/motion/presets'
import { cn } from '@/lib/utils'
import type { Tier } from '@/lib/tiers'
import type { Json } from '@/types/database'
import { PlanSummary } from './plan-summary'

type Tab = 'resumo' | 'dieta' | 'treino'

type NutritionPlan = {
  id: string
  title: string
  valid_from: string
  valid_until: string | null
  generated_at?: string | null
  nutrition_plan_meals: {
    id: string
    meal_type: string
    time: string | null
    foods_json: Json
    sort_order: number
    observations?: string | null
  }[]
} | null

type Exercise = {
  id: string
  name: string
  sets: number | null
  reps: string | null
  rest_seconds: number | null
  notes: string | null
  sort_order: number
}

type WorkoutPlan = {
  id: string
  title: string
  description: string | null
  created_at: string
  day_of_week: string | null
  workout_plan_exercises: Exercise[]
}

type Completion = {
  id: string
  title: string
  plan_id: string | null
  duration_min: number | null
  notes: string | null
  completed_at: string
}

interface Props {
  activeTab: Tab
  adherence: {
    checkinsThisWeek: number
    trainedThisWeek: number
    completionsThisWeek: number
    totalCheckinsGoal: number
  }
  nutritionPlan: NutritionPlan
  dayTargets: Record<DayType, DayTargets> | null
  alerts: AlertItem[] | null
  shoppingList: ShoppingCategory[] | null
  workoutPlans: WorkoutPlan[]
  completions: Completion[]
  patientId: string
  initialWaterMl: number
  completedMealIds: string[]
  completedPlanIdsToday: string[]
  tier: Tier
  nutritionSource?: 'ai' | 'specialist'
}

const TABS: {
  key: Tab
  labelKey: 'tabs.summary' | 'tabs.diet' | 'tabs.workout'
  icon: typeof FileText
}[] = [
  { key: 'resumo', labelKey: 'tabs.summary', icon: FileText },
  { key: 'dieta', labelKey: 'tabs.diet', icon: Utensils },
  { key: 'treino', labelKey: 'tabs.workout', icon: Dumbbell },
]

const DIET_TEMPLATES = [
  {
    title: 'Equilíbrio diário',
    body: 'Base de café, almoço, lanche e jantar para aderência sem complicar.',
  },
  {
    title: 'Alta proteína',
    body: 'Distribui proteína nas refeições e deixa margem para treino.',
  },
  {
    title: 'Rotina corrida',
    body: 'Refeições simples, substituições rápidas e preparo prático.',
  },
]

const WORKOUT_TEMPLATES = [
  {
    title: 'Full body 3x',
    body: 'Três sessões completas para iniciar com segurança.',
  },
  {
    title: 'Divisão 4 dias',
    body: 'Parte superior, inferior, descanso ativo e variação progressiva.',
  },
  {
    title: 'Força + cardio',
    body: 'Combina musculação, condicionamento e metas de constância.',
  },
]

const DEFAULT_MEALS = [
  { meal_type: 'Café da manhã', time: '08:00', items: 'Ovos mexidos, pão integral, fruta e café sem açúcar' },
  { meal_type: 'Almoço', time: '12:30', items: 'Arroz, feijão, frango grelhado, salada e azeite' },
  { meal_type: 'Lanche', time: '16:00', items: 'Iogurte natural, banana, aveia e castanhas' },
  { meal_type: 'Jantar', time: '20:00', items: 'Batata ou mandioca, peixe, legumes e folhas' },
]

const DIET_GUIDE_STEPS = [
  ['1', 'Veja a refeição do horário', 'Cada bloco mostra hora, alimentos e observações para seguir sem procurar em outro lugar.'],
  ['2', 'Marque quando concluir', 'O check do prato alimenta adesão, streak, progresso e próximos ajustes.'],
  ['3', 'Troque com inteligência', 'Ao clicar em um alimento, a lateral sugere substituições próximas em macros.'],
  ['4', 'Evolua com especialista', 'Quando houver plano humano, ele substitui o template automaticamente.'],
] as const

function ManualNutritionForm({ onSaved }: { onSaved: () => void }) {
  const [title, setTitle] = useState('Plano alimentar criado por mim')
  const [meals, setMeals] = useState(DEFAULT_MEALS)
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  function updateMeal(index: number, key: keyof (typeof DEFAULT_MEALS)[number], value: string) {
    setMeals((current) => current.map((meal, i) => (i === index ? { ...meal, [key]: value } : meal)))
  }

  function save(event: React.FormEvent) {
    event.preventDefault()
    setError(null)
    startTransition(async () => {
      const payload = {
        title,
        meals: meals
          .filter((meal) => meal.meal_type.trim() && meal.items.trim())
          .map((meal) => ({
            meal_type: meal.meal_type.trim(),
            time: meal.time.trim() || null,
            items: meal.items.split(',').map((item) => item.trim()).filter(Boolean),
          })),
      }

      const res = await fetch('/api/patient/manual-nutrition-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      if (!res.ok) {
        setError('Não foi possível salvar sua dieta. Revise os campos e tente novamente.')
        return
      }

      onSaved()
    })
  }

  return (
    <form onSubmit={save} className="mt-4 rounded-[24px] border border-[var(--color-border)] bg-[var(--color-bg2)] p-4">
      <div className="flex items-start gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-brand-primary/10 text-brand-primary">
          <PencilLine size={18} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-syne text-sm font-extrabold text-text-primary">Criar dieta manual</p>
          <p className="mt-1 text-xs leading-relaxed text-text-muted">
            Use vírgulas para separar alimentos. Receita fica no catálogo; aqui é a estrutura do seu dia.
          </p>
        </div>
      </div>

      <label className="mt-4 block">
        <span className="label-eyebrow">Nome do plano</span>
        <input
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          className="mt-1 w-full rounded-input border border-[var(--color-border)] bg-background px-3 py-2 text-sm text-text-primary outline-none focus:border-brand-primary"
        />
      </label>

      <div className="mt-3 space-y-2">
        {meals.map((meal, index) => (
          <div key={index} className="grid gap-2 rounded-2xl border border-[var(--color-border)] bg-black/10 p-3 md:grid-cols-[1fr_100px_2fr]">
            <input
              value={meal.meal_type}
              onChange={(event) => updateMeal(index, 'meal_type', event.target.value)}
              aria-label="Tipo de refeição"
              className="rounded-input border border-[var(--color-border)] bg-background px-3 py-2 text-sm text-text-primary outline-none focus:border-brand-primary"
            />
            <input
              value={meal.time}
              onChange={(event) => updateMeal(index, 'time', event.target.value)}
              aria-label="Horário"
              placeholder="08:00"
              className="rounded-input border border-[var(--color-border)] bg-background px-3 py-2 text-sm text-text-primary outline-none focus:border-brand-primary"
            />
            <input
              value={meal.items}
              onChange={(event) => updateMeal(index, 'items', event.target.value)}
              aria-label="Alimentos"
              className="rounded-input border border-[var(--color-border)] bg-background px-3 py-2 text-sm text-text-primary outline-none focus:border-brand-primary"
            />
          </div>
        ))}
      </div>

      {error && <p className="mt-3 rounded-input border border-danger/30 bg-danger/10 px-3 py-2 text-xs text-danger">{error}</p>}

      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setMeals((current) => [...current, { meal_type: 'Nova refeição', time: '', items: '' }])}
          className="inline-flex min-h-10 items-center gap-2 rounded-input border border-[var(--color-border)] px-3 font-syne text-xs font-bold text-text-primary"
        >
          <Plus size={14} /> Adicionar refeição
        </button>
        <button
          type="submit"
          disabled={isPending}
          className="inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-input bg-brand-primary px-4 font-syne text-xs font-black text-on-primary disabled:opacity-60"
        >
          {isPending ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={14} />}
          {isPending ? 'Salvando...' : 'Salvar dieta'}
        </button>
      </div>
    </form>
  )
}

function PlanLaunchPanel({
  kind,
  tier,
}: {
  kind: 'nutrition' | 'workout'
  tier: Tier
}) {
  const router = useRouter()
  const currentSearch = useSearchParams()
  const [manualOpen, setManualOpen] = useState(currentSearch?.get('create') === 'manual')
  const [status, setStatus] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()
  const isNutrition = kind === 'nutrition'
  const templates = isNutrition ? DIET_TEMPLATES : WORKOUT_TEMPLATES

  function refreshTo(tab: Tab) {
    router.replace(`/meu-plano?tab=${tab}`)
    router.refresh()
  }

  function generatePlan() {
    setError(null)
    setStatus(null)
    startTransition(async () => {
      const free = tier === 'free'
      const res = await fetch(free ? '/api/onboarding/finish' : '/api/plan/regenerate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: free ? undefined : JSON.stringify({ kind: isNutrition ? 'both' : 'workout' }),
      })

      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        if (data?.error === 'starter_program_only') {
          router.push('/plano-profissional?upgrade=pro#checkout')
          return
        }
        setError('Não foi possível gerar agora. Confira seus dados e tente novamente.')
        return
      }

      setStatus(isNutrition ? 'Dieta + treino gerados. Abrindo seu plano...' : 'Treino gerado. Abrindo divisão semanal...')
      setTimeout(() => refreshTo(isNutrition ? 'dieta' : 'treino'), 650)
    })
  }

  function activateBaseDiet() {
    setError(null)
    setStatus(null)
    startTransition(async () => {
      const res = await fetch('/api/patient/manual-nutrition-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: 'Dieta base saudável Apexy',
          meals: DEFAULT_MEALS,
        }),
      })

      if (!res.ok) {
        setError('Não foi possível ativar a dieta base agora. Tente novamente.')
        return
      }

      setStatus('Dieta base ativada. Abrindo sua visualização...')
      setTimeout(() => refreshTo('dieta'), 650)
    })
  }

  return (
    <section className="relative overflow-hidden rounded-[28px] border border-brand-primary/25 bg-[linear-gradient(135deg,rgb(var(--color-primary-rgb)/0.10),rgba(255,255,255,0.035))] p-5">
      <div className="pointer-events-none absolute -right-20 -top-20 h-60 w-60 rounded-full bg-brand-primary/15 blur-3xl" />
      <div className="relative grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div>
          <p className="inline-flex items-center gap-2 font-syne text-[10px] font-black uppercase tracking-[0.16em] text-brand-primary">
            <Sparkles size={13} /> {isNutrition ? 'Dieta + treino integrados' : 'Treino guiado'}
          </p>
          <h2 className="mt-2 font-syne text-2xl font-extrabold text-text-primary">
            {isNutrition ? 'Comece por uma dieta base saudável.' : 'Seu treino ainda não foi cadastrado.'}
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-text-muted">
            {isNutrition
              ? 'Todo usuário pode ter uma base guiada para entender a dinâmica do plano. Receitas ficam como dicas culinárias no catálogo; dieta é rotina, porções, horários e adesão.'
              : 'Escolha um modelo pronto da IA ou crie seu treino manual na área de Treino.'}
          </p>

          <div className="mt-4 grid gap-3 md:grid-cols-3">
            {templates.map((template) => (
              <button
                key={template.title}
                type="button"
                onClick={generatePlan}
                disabled={isPending}
                className="rounded-2xl border border-[var(--color-border)] bg-[var(--material-control)] p-3 text-left transition hover:border-brand-primary/40 hover:bg-[var(--material-active)] disabled:opacity-60"
              >
                <p className="font-syne text-sm font-bold text-text-primary">{template.title}</p>
                <p className="mt-1 text-xs leading-relaxed text-text-muted">{template.body}</p>
              </button>
            ))}
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={isNutrition ? activateBaseDiet : generatePlan}
              disabled={isPending}
              className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-input bg-brand-primary px-4 font-syne text-sm font-black text-on-primary disabled:opacity-60 md:flex-none"
            >
              {isPending ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
              {isNutrition ? 'Ativar dieta base saudável' : 'Gerar treino pronto'}
            </button>
            {isNutrition ? (
              <>
                <button
                  type="button"
                  onClick={generatePlan}
                  disabled={isPending}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-input border border-brand-primary/30 bg-brand-primary/10 px-4 font-syne text-sm font-bold text-brand-primary disabled:opacity-60"
                >
                  <Sparkles size={16} /> Gerar dieta + treino com IA
                </button>
                <button
                  type="button"
                  onClick={() => setManualOpen((open) => !open)}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-input border border-[var(--color-border)] px-4 font-syne text-sm font-bold text-text-primary"
                >
                  <PencilLine size={16} /> Criar dieta manual
                </button>
              </>
            ) : (
              <Link
                href="/treino?create=manual"
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-input border border-[var(--color-border)] px-4 font-syne text-sm font-bold text-text-primary"
              >
                <PencilLine size={16} /> Criar treino manual
              </Link>
            )}
          </div>

          {status && <p className="mt-3 rounded-input border border-brand-primary/30 bg-brand-primary/10 px-3 py-2 text-xs text-brand-primary">{status}</p>}
          {error && <p className="mt-3 rounded-input border border-danger/30 bg-danger/10 px-3 py-2 text-xs text-danger">{error}</p>}

          {isNutrition && manualOpen && <ManualNutritionForm onSaved={() => refreshTo('dieta')} />}
        </div>

        <aside className="rounded-[24px] border border-[var(--color-border)] bg-[var(--color-bg2)] p-4">
          <p className="font-syne text-sm font-extrabold text-text-primary">
            {isNutrition ? 'Como usar sua dieta' : 'Como fica o fluxo'}
          </p>
          {isNutrition && (
            <div className="mt-3 rounded-2xl border border-brand-primary/20 bg-brand-primary/10 p-3">
              <p className="font-syne text-[11px] font-black uppercase tracking-[0.14em] text-brand-primary">
                Template base
              </p>
              <div className="mt-2 space-y-2">
                {DEFAULT_MEALS.map((meal) => (
                  <div key={meal.meal_type} className="rounded-xl border border-[var(--color-border)] bg-black/10 px-3 py-2">
                    <p className="font-syne text-xs font-bold text-text-primary">
                      {meal.time} · {meal.meal_type}
                    </p>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-text-muted">{meal.items}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
          <div className="mt-3 space-y-3">
            {(isNutrition
              ? DIET_GUIDE_STEPS
              : [
                  ['1', 'IA gera base', 'Dieta e treino entram juntos no seu plano.'],
                  ['2', 'Você ajusta', 'Pode criar manualmente sem depender de assinatura.'],
                  ['3', 'Especialista escala', 'Pro/Master entram quando quiser revisão humana.'],
                ] as const
            ).map(([step, title, body]) => (
              <div key={step} className="flex gap-3 rounded-2xl border border-[var(--color-border)] bg-black/10 p-3">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand-primary font-syne text-xs font-black text-on-primary">
                  {step}
                </span>
                <div>
                  <p className="font-syne text-xs font-bold text-text-primary">{title}</p>
                  <p className="mt-1 text-xs leading-relaxed text-text-muted">{body}</p>
                </div>
              </div>
            ))}
          </div>
          <Link
            href="/plano-profissional#planos"
            className="mt-4 inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-input border border-brand-primary/30 bg-brand-primary/10 px-3 font-syne text-xs font-bold text-brand-primary"
          >
            Ver opções com especialista <ArrowRight size={13} />
          </Link>
        </aside>
      </div>
    </section>
  )
}

export function PlanTabs({
  activeTab,
  adherence,
  nutritionPlan,
  dayTargets,
  alerts,
  shoppingList,
  workoutPlans,
  completions,
  patientId,
  initialWaterMl,
  completedMealIds,
  completedPlanIdsToday,
  tier,
  nutritionSource = 'specialist',
}: Props) {
  const t = useTranslations('my-plan')
  const currentSearch = useSearchParams()

  const hrefFor = (tab: Tab) => {
    const params = new URLSearchParams(currentSearch?.toString() ?? '')
    if (tab === 'resumo') params.delete('tab')
    else params.set('tab', tab)
    params.delete('generate')
    params.delete('create')
    const qs = params.toString()
    return qs ? `/meu-plano?${qs}` : '/meu-plano'
  }

  return (
    <div className="space-y-5">
      <LayoutGroup id="plan-tabs">
        <nav className="material-bar inline-flex max-w-full flex-wrap gap-1 rounded-2xl p-1">
          {TABS.map((tab) => {
            const active = tab.key === activeTab
            const Icon = tab.icon
            return (
              <motion.div key={tab.key} whileTap={tapScale}>
                <Link
                  href={hrefFor(tab.key)}
                  scroll={false}
                  className={cn(
                    'relative inline-flex min-h-9 items-center rounded-xl px-4 py-2 font-syne text-[13px] font-semibold transition-colors',
                    active ? 'text-text-primary' : 'text-text-muted hover:text-text-primary',
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="plan-tab-pill"
                      className="absolute inset-0 rounded-xl bg-[var(--material-active)] shadow-[0_1px_0_rgba(255,255,255,0.08)_inset]"
                      transition={springLayout}
                    />
                  )}
                  <span className="relative z-10 inline-flex items-center gap-2">
                    <Icon size={14} aria-hidden />
                    {t(tab.labelKey)}
                  </span>
                </Link>
              </motion.div>
            )
          })}
        </nav>
      </LayoutGroup>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={activeTab} variants={slideX(1)} initial="hidden" animate="show" exit="exit">
          {activeTab === 'resumo' && (
            <PlanSummary
              adherence={adherence}
              hasNutritionPlan={!!nutritionPlan}
              nutritionPlan={nutritionPlan}
              workoutPlans={workoutPlans}
            />
          )}

          {activeTab === 'dieta' && (
            <div className="space-y-4">
              {!nutritionPlan ? (
                <PlanLaunchPanel kind="nutrition" tier={tier} />
              ) : (
                <>
                  {alerts && alerts.length > 0 && <AlertsBanner alerts={alerts} />}
                  {nutritionPlan.id && (
                    <a
                      href={`/api/prescricoes/${nutritionPlan.id}/pdf?type=nutrition`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 rounded-card bg-brand-primary px-4 py-2 font-syne text-xs font-bold text-on-primary transition-opacity hover:opacity-90"
                    >
                      <FileText size={13} /> Baixar plano em PDF
                    </a>
                  )}
                  <NutritionPlanView
                    plan={nutritionPlan}
                    patientId={patientId}
                    completedMealIds={completedMealIds}
                    source={nutritionSource}
                  />
                  {dayTargets && (
                    <details className="group">
                      <summary className="cursor-pointer list-none py-1 font-syne text-[11px] font-semibold uppercase tracking-wider text-text-muted transition-colors hover:text-text-primary">
                        Alvos por tipo de dia
                      </summary>
                      <div className="mt-2">
                        <DayTypeSwitcher targets={dayTargets} />
                      </div>
                    </details>
                  )}
                  <div className="lg:hidden">
                    <HydrationTracker patientId={patientId} initialWaterMl={initialWaterMl} />
                  </div>
                  {shoppingList && shoppingList.length > 0 && <ShoppingListGrid list={shoppingList} />}
                </>
              )}
            </div>
          )}

          {activeTab === 'treino' && (
            <div className="space-y-4">
              {workoutPlans.length === 0 ? (
                <PlanLaunchPanel kind="workout" tier={tier} />
              ) : (
                <WorkoutPlans
                  patientId={patientId}
                  plans={workoutPlans}
                  completions={completions}
                  completedPlanIdsToday={completedPlanIdsToday}
                />
              )}
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  )
}
