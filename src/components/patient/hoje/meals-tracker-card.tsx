'use client'

import Link from 'next/link'
import { motion } from 'framer-motion'
import { Camera, Check } from 'lucide-react'
import { MealPlateArt, mealPlateToneForType } from '@/components/patient/meal-plate-art'

interface PlanMeal {
  id: string
  meal_type: string
  time: string | null
  sort_order: number
}

interface Props {
  planMeals: PlanMeal[]
  completedIds: Set<string>
  todayKcal?: number
  todayCount?: number
}

const MEAL_TYPE_LABELS: Record<string, string> = {
  breakfast: 'Café',
  cafe_da_manha: 'Café',
  morning_snack: 'Lanche',
  lanche_manha: 'Lanche M.',
  lunch: 'Almoço',
  almoco: 'Almoço',
  afternoon_snack: 'Lanche',
  lanche_tarde: 'Lanche T.',
  dinner: 'Jantar',
  jantar: 'Jantar',
  supper: 'Ceia',
  ceia: 'Ceia',
  pre_workout: 'Pré-treino',
  post_workout: 'Pós-treino',
  snack: 'Lanche',
}

function labelFor(mealType: string): string {
  const key = mealType.toLowerCase().replace(/[\s-]/g, '_')
  return MEAL_TYPE_LABELS[key] ?? mealType
}

function nextPendingId(meals: PlanMeal[], completed: Set<string>, currentTime: string): string | null {
  // Próxima refeição = primeira pendente cujo `time` >= agora; senão a primeira pendente em ordem.
  const pending = meals.filter((m) => !completed.has(m.id))
  if (pending.length === 0) return null
  const upcoming = pending.find((m) => (m.time ?? '99:99') >= currentTime)
  return (upcoming ?? pending[0]).id
}

export function MealsTrackerCard({ planMeals, completedIds, todayKcal = 0, todayCount = 0 }: Props) {
  const total = planMeals.length
  const done = planMeals.filter((m) => completedIds.has(m.id)).length

  // Hora atual em "HH:mm" (cliente — best-effort, evita SSR mismatch via formato consistente)
  const now = new Date()
  const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
  const nextId = nextPendingId(planMeals, completedIds, currentTime)

  return (
    <div className="apex-card relative overflow-hidden p-5">
      <MealPlateArt tone="fresh" compact className="pointer-events-none absolute right-4 top-8 h-20 w-20 opacity-35" />
      <div className="relative z-10 flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="apex-icon-tile flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-[16px]">
            <Camera size={20} className="text-brand-primary" />
          </div>
          <div className="min-w-0">
            <p className="font-syne text-sm font-extrabold leading-tight text-text-primary">
              Refeições do dia
            </p>
            <p className="mt-0.5 truncate text-xs leading-tight text-text-muted">
              {todayCount > 0
                ? `${Math.round(todayKcal)} kcal logados em ${todayCount} ${todayCount === 1 ? 'foto' : 'fotos'}`
                : 'Tire foto e o Apex calcula os macros'}
            </p>
          </div>
        </div>
        <span className="numeric flex-shrink-0 font-syne text-base font-bold text-text-primary">
          {done}<span className="text-text-muted">/{total}</span>
        </span>
      </div>

      {/* Strip de pratos */}
      <div className="relative z-10 mt-4 flex items-end justify-between gap-2">
        {planMeals.map((meal) => {
          const isDone = completedIds.has(meal.id)
          const isNext = !isDone && meal.id === nextId
          return (
            <Link
              key={meal.id}
              href={`/nutricao/foto?slot=${meal.id}`}
              className="group flex flex-1 min-w-0 flex-col items-center gap-1.5"
              aria-label={`${labelFor(meal.meal_type)}: ${isDone ? 'concluído' : 'pendente'}`}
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
                      ? { duration: 1.6, repeat: Infinity, ease: 'easeInOut' }
                      : { duration: 0 }
                }
                className={[
                  'relative flex h-10 w-10 items-center justify-center rounded-full transition-colors',
                  isDone
                    ? 'border border-brand-primary/40 bg-brand-primary/15 text-brand-primary'
                    : isNext
                      ? 'border border-brand-primary/30 bg-[var(--material-control)] text-text-primary'
                      : 'border border-[var(--color-border)] bg-[var(--material-control)] text-text-muted group-hover:border-brand-primary/30 group-hover:text-brand-primary',
                ].join(' ')}
              >
                {isDone ? (
                  <Check size={16} strokeWidth={2.5} />
                ) : (
                  <>
                    <MealPlateArt
                      tone={mealPlateToneForType(meal.meal_type)}
                      compact
                      className="absolute inset-1 opacity-35"
                    />
                    <span className="relative z-10 text-[10px] font-bold tracking-tight">
                    {meal.time?.slice(0, 5) ?? labelFor(meal.meal_type).slice(0, 3)}
                    </span>
                  </>
                )}
              </motion.div>
              <span
                className={[
                  'truncate max-w-full text-[10px] font-medium tracking-tight transition-colors',
                  isDone ? 'text-brand-primary' : isNext ? 'text-text-primary' : 'text-text-muted',
                ].join(' ')}
              >
                {labelFor(meal.meal_type)}
              </span>
            </Link>
          )
        })}
      </div>

      {done === total && total > 0 && (
        <motion.div
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full border border-brand-primary/25 bg-brand-primary/10 px-2 py-0.5 text-[10px] font-semibold text-brand-primary"
        >
          <Check size={10} /> Concluído
        </motion.div>
      )}
    </div>
  )
}
