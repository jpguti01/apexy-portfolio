import { Utensils } from 'lucide-react'
import { MealPlateArt, mealPlateToneForType } from '@/components/patient/meal-plate-art'

interface Props {
  meal: { meal_type: string; time: string | null; primary_food: string | null } | null
}

const MEAL_LABELS: Record<string, string> = {
  cafe: 'Café',
  cafe_da_manha: 'Café da manhã',
  lanche_manha: 'Lanche',
  almoco: 'Almoço',
  lanche_tarde: 'Lanche',
  jantar: 'Jantar',
  ceia: 'Ceia',
}

export function NextMealMiniCard({ meal }: Props) {
  if (!meal) return null
  return (
    <div className="apex-card relative overflow-hidden p-4">
      <MealPlateArt
        tone={mealPlateToneForType(meal.meal_type)}
        compact
        className="pointer-events-none absolute right-3 top-8 h-16 w-16 opacity-80"
      />
      <h3 className="relative z-10 mb-2 flex items-center gap-2 font-syne text-sm font-bold">
        <Utensils size={14} className="text-brand-primary" />
        Próxima refeição
      </h3>
      <div className="relative z-10 flex items-baseline justify-between gap-3 pr-14">
        <span className="font-syne font-extrabold">
          {MEAL_LABELS[meal.meal_type] ?? meal.meal_type}
        </span>
        {meal.time && (
          <span className="text-[11px] text-text-muted font-mono">{meal.time}</span>
        )}
      </div>
      {meal.primary_food && (
        <p className="relative z-10 mt-1 truncate pr-14 text-xs text-text-muted">{meal.primary_food}</p>
      )}
    </div>
  )
}
