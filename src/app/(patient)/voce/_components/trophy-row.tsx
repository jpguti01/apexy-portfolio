import Link from 'next/link'
import { ChevronRight, Trophy } from 'lucide-react'

interface TrophyDef {
  id: string
  threshold: number
  label: string
  color: string
  display_order: number
}

interface Props {
  catalog: TrophyDef[]
  unlockedIds: Set<string>
  ctaHref?: string         // override pra perfil público
}

/**
 * Mostra até 4 troféus: prioriza os 2 mais recentes desbloqueados + os 2 próximos.
 * Catálogo + status vêm do banco — só renderização aqui.
 */
export function TrophyRow({ catalog, unlockedIds, ctaHref = '/progresso?tab=conquistas' }: Props) {
  if (catalog.length === 0) return null

  const sorted = [...catalog].sort((a, b) => a.threshold - b.threshold)
  const items = sorted.map(t => ({ ...t, unlocked: unlockedIds.has(t.id) }))

  const firstLocked = items.findIndex(t => !t.unlocked)
  const startIdx = firstLocked === -1
    ? Math.max(0, items.length - 4)
    : Math.max(0, firstLocked - 2)
  const visible = items.slice(startIdx, startIdx + 4)

  const count = unlockedIds.size

  return (
    <div className="bg-[var(--material-card)] border border-[var(--color-border)] rounded-2xl p-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <p className="font-syne text-base font-bold text-text-primary">Coleção de troféus</p>
          <p className="text-[11px] text-text-muted mt-0.5">{count} conquistado{count === 1 ? '' : 's'}</p>
        </div>
        <Link
          href={ctaHref}
          className="flex items-center gap-1 text-[11px] text-brand-primary hover:underline"
        >
          Todos <ChevronRight size={12} />
        </Link>
      </div>

      <div className="grid grid-cols-4 gap-3">
        {visible.map(t => (
          <div key={t.id} className="flex flex-col items-center">
            <div
              className={`relative w-14 h-16 flex items-center justify-center ${
                t.unlocked ? '' : 'opacity-35 grayscale'
              }`}
            >
              <svg viewBox="0 0 52 60" className="absolute inset-0 w-full h-full">
                <polygon
                  points="26,2 49,15 49,45 26,58 3,45 3,15"
                  fill={`${t.color}22`}
                  stroke={t.color}
                  strokeWidth="2"
                />
              </svg>
              <div className="relative flex flex-col items-center">
                <Trophy size={11} style={{ color: t.color }} />
                <span className="font-syne font-extrabold text-[13px] text-text-primary leading-none mt-0.5 numeric">
                  {t.threshold}
                </span>
              </div>
            </div>
            <p className="text-[9px] text-text-muted text-center mt-1.5 leading-tight truncate w-full">
              {t.label}
            </p>
          </div>
        ))}
      </div>
    </div>
  )
}
