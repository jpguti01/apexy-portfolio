import Link from 'next/link'
import { ChevronRight, Trophy } from 'lucide-react'
import type { AchievementDifficulty, UnlockedAchievement } from '@/types/achievements'
import { getLucideByName } from '@/lib/icons/lucide-by-name'

interface Props {
  unlocked: UnlockedAchievement[]
}

const DIFFICULTY_STYLE: Record<AchievementDifficulty, string> = {
  facil:   'border-stone-400/25',
  normal:  'border-sky-400/25',
  medio:   'border-amber-400/25',
  dificil: 'border-orange-400/25',
  ultra:   'border-violet-400/30',
}

export function HighlightedAchievements({ unlocked }: Props) {
  const top = unlocked.slice(0, 6)

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-syne text-lg font-bold text-text-primary">Conquistas</h2>
        <Link
          href="/progresso?tab=conquistas"
          className="inline-flex items-center gap-0.5 rounded-full border border-[var(--color-border)] px-2.5 py-1 font-syne text-[11px] font-semibold text-text-muted transition-colors hover:border-brand-primary/30 hover:text-brand-primary"
        >
          Ver todas <ChevronRight size={12} />
        </Link>
      </div>

      {top.length === 0 ? (
        <div className="apex-card p-6 text-center">
          <div className="apex-icon-tile mx-auto mb-3">
            <Trophy size={18} className="text-brand-primary" />
          </div>
          <p className="text-xs text-text-muted">
            Complete check-ins e desafios para desbloquear suas primeiras conquistas.
          </p>
        </div>
      ) : (
        <div className="-mx-5 overflow-x-auto px-5 scrollbar-none lg:mx-0 lg:px-0">
          <div className="flex gap-3 pb-1">
            {top.map((a) => {
              const Icon = getLucideByName(a.icon)
              return (
                <article
                  key={a.id}
                  className={`min-w-[152px] max-w-[152px] rounded-[22px] border bg-[var(--material-card)] p-4 text-center shadow-card ${DIFFICULTY_STYLE[a.difficulty] ?? 'border-[var(--color-border)]'}`}
                >
                  <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl border border-[var(--color-border)] bg-[var(--material-control)] text-brand-primary">
                    <Icon size={20} strokeWidth={1.8} />
                  </div>
                  <p className="mt-3 font-syne text-xs font-bold leading-tight text-text-primary">{a.title}</p>
                  <p className="mt-1 line-clamp-2 text-[10px] leading-snug text-text-muted">{a.description}</p>
                  <p className="mt-3 font-syne text-[10px] font-bold text-brand-primary">+{a.xp_reward} XP</p>
                </article>
              )
            })}
          </div>
        </div>
      )}
    </section>
  )
}
