// src/components/patient/difficulty-badge.tsx
import { cn } from '@/lib/utils'
import type { AchievementDifficulty } from '@/types/achievements'

const STYLES: Record<AchievementDifficulty, { label: string; className: string }> = {
  facil:   { label: 'Fácil',   className: 'bg-stone-500/15 text-stone-300 border-stone-500/30' },
  normal:  { label: 'Normal',  className: 'bg-sky-500/15 text-sky-300 border-sky-500/30' },
  medio:   { label: 'Médio',   className: 'bg-amber-500/15 text-amber-300 border-amber-500/30' },
  dificil: { label: 'Difícil', className: 'bg-orange-500/15 text-orange-400 border-orange-500/30' },
  ultra:   { label: 'Ultra',   className: 'bg-violet-500/15 text-violet-300 border-violet-500/30' },
}

export function DifficultyBadge({ difficulty, className }: {
  difficulty: AchievementDifficulty
  className?: string
}) {
  const style = STYLES[difficulty] ?? STYLES.normal
  return (
    <span className={cn(
      'inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border',
      style.className,
      className,
    )}>
      {style.label}
    </span>
  )
}
