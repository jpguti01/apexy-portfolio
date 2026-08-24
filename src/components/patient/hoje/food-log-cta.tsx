import Link from 'next/link'
import { Camera, ChevronRight } from 'lucide-react'

export function FoodLogCta({ todayKcal = 0, todayCount = 0 }: { todayKcal?: number; todayCount?: number }) {
  const hasLogs = todayCount > 0

  return (
    <Link
      href="/nutricao/foto"
      className="apex-card apex-card-interactive group block w-full p-4"
    >
      <div className="flex items-center gap-3">
        <div className="apex-icon-tile flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-[16px]">
          <Camera size={20} className="text-brand-primary" />
        </div>
        <div className="min-w-0 flex-1 text-left">
          <p className="font-syne text-sm font-extrabold leading-tight text-text-primary">
            Registrar refeição
          </p>
          <p className="mt-0.5 truncate text-xs leading-tight text-text-muted">
            {hasLogs
              ? `Hoje: ${Math.round(todayKcal)} kcal em ${todayCount} ${todayCount === 1 ? 'refeição' : 'refeições'}`
              : 'Tire uma foto e o Apex calcula os macros'}
          </p>
        </div>
        <ChevronRight
          size={16}
          className="flex-shrink-0 text-text-muted transition-transform group-hover:translate-x-0.5"
        />
      </div>
    </Link>
  )
}
