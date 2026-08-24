import Link from 'next/link'
import { ArrowRight, Utensils } from 'lucide-react'
import { MealPlateArt, mealPlateToneForType } from '@/components/patient/meal-plate-art'

interface Props {
  meal: {
    meal_type: string
    time: string | null
    foods_summary: string | null
    macros: { p: number; c: number; g: number; kcal: number } | null
  } | null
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

export function NextMealCard({ meal }: Props) {
  if (!meal) {
    return (
      <div className="apex-card p-4">
        <h3 className="font-syne text-sm font-bold mb-2">Próxima refeição</h3>
        <p className="text-xs text-text-muted">Sem refeições no plano hoje.</p>
        <Link
          href="/meu-plano?tab=dieta"
          className="mt-3 inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-2xl bg-brand-primary px-3 py-2 font-syne text-xs font-black text-on-primary transition hover:opacity-90"
        >
          Abrir dieta
          <ArrowRight size={14} />
        </Link>
      </div>
    )
  }

  const label = MEAL_LABELS[meal.meal_type] ?? meal.meal_type

  return (
    <div className="apex-card relative overflow-hidden p-4">
      <MealPlateArt
        tone={mealPlateToneForType(meal.meal_type)}
        compact
        className="pointer-events-none absolute right-3 top-10 h-16 w-16 opacity-80"
      />
      <div className="relative z-10 mb-2 flex items-center justify-between gap-3">
        <h3 className="flex items-center gap-2 font-syne text-sm font-bold">
          <Utensils size={14} className="text-brand-primary" />
          {label}
        </h3>
        {meal.time && (
          <span className="text-[11px] text-text-muted font-mono">{meal.time}</span>
        )}
      </div>
      {meal.foods_summary && (
        <p className="relative z-10 mb-2 line-clamp-2 pr-16 text-xs text-text-muted">
          {meal.foods_summary}
        </p>
      )}
      {meal.macros && (
        <div className="relative z-10 grid grid-cols-4 gap-1 text-center">
          {[
            { label: 'P', value: Math.round(meal.macros.p) },
            { label: 'C', value: Math.round(meal.macros.c) },
            { label: 'G', value: Math.round(meal.macros.g) },
            { label: 'kcal', value: Math.round(meal.macros.kcal) },
          ].map((m) => (
            <div key={m.label}>
              <div className="text-sm font-syne font-extrabold">{m.value}</div>
              <div className="text-[9px] text-text-faint uppercase">{m.label}</div>
            </div>
          ))}
        </div>
      )}
      <Link
        href="/nutricao/foto"
        className="relative z-10 mt-3 inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-2xl bg-brand-primary px-3 py-2 font-syne text-xs font-black text-on-primary transition hover:opacity-90"
      >
        Registrar {label}
        <ArrowRight size={14} />
      </Link>
    </div>
  )
}
