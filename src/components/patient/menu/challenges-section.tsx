import type { UserChallenge } from '@/lib/challenges/queries'
import { ChallengeCard } from './challenge-card'

interface Props {
  items: UserChallenge[]
}

export function ChallengesSection({ items }: Props) {
  if (items.length === 0) return null

  const joined = items.filter((i) => i.joined).length
  const completed = items.filter((i) => i.completed).length

  const sorted = [...items].sort((a, b) => {
    if (a.completed !== b.completed) return a.completed ? 1 : -1
    if (a.joined !== b.joined) return a.joined ? -1 : 1
    return b.progress - a.progress
  })

  return (
    <section className="space-y-3">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h2 className="font-syne text-lg font-bold text-text-primary">Desafios</h2>
          <p className="text-[11px] text-text-muted">Metas curtas para manter o ritmo.</p>
        </div>
        <span className="rounded-full border border-[var(--color-border)] bg-[var(--material-card)] px-2.5 py-1 text-[11px] text-text-muted">
          {joined} ativo{joined !== 1 ? 's' : ''}
          {completed > 0 && ` · ${completed} concluído${completed !== 1 ? 's' : ''}`}
        </span>
      </div>
      <div className="-mx-5 overflow-x-auto px-5 snap-x snap-mandatory scrollbar-none">
        <div className="flex gap-3 pb-1">
          {sorted.map((uc) => (
            <ChallengeCard key={uc.challenge.id} uc={uc} />
          ))}
        </div>
      </div>
    </section>
  )
}
