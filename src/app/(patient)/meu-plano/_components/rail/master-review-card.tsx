import { CalendarClock } from 'lucide-react'

interface Props {
  daysUntilNextReview: number
}

export function MasterReviewCard({ daysUntilNextReview }: Props) {
  const isOverdue = daysUntilNextReview < 0
  const value = Math.abs(daysUntilNextReview)
  return (
    <div className="apex-card p-4 border border-purple-500/30 bg-purple-500/5">
      <h3 className="font-syne text-sm font-bold mb-2 flex items-center gap-2 text-purple-400">
        <CalendarClock size={14} />
        Plano Master
      </h3>
      <p className="text-xs text-text-primary">
        {isOverdue ? (
          <>
            <span className="font-bold text-purple-400">
              {value} {value === 1 ? 'dia atrasada' : 'dias atrasada'}
            </span>{' '}
            — sua revisão mensal
          </>
        ) : (
          <>
            <span className="font-bold">{value}</span>{' '}
            {value === 1 ? 'dia' : 'dias'} até a próxima revisão
          </>
        )}
      </p>
    </div>
  )
}
