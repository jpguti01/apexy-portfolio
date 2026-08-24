import type { SpecialistContext } from '@/lib/specialist/data'

interface Props {
  context: SpecialistContext
}

export function SpecialistAttribution({ context: ctx }: Props) {
  const reviewLabel = ctx.lastActivity.label ?? 'Plano em uso'
  const nextLabel = ctx.daysUntilNextReview !== null && ctx.daysUntilNextReview > 0
    ? `próxima em ${ctx.daysUntilNextReview} dias`
    : 'próxima revisão pendente'

  const initials = ctx.doctor.name.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase()

  return (
    <div className="flex items-center gap-2 text-xs text-text-muted">
      {ctx.doctor.avatarUrl ? (
        <img
          src={ctx.doctor.avatarUrl}
          alt={ctx.doctor.name}
          width={20}
          height={20}
          className="rounded-full object-cover"
        />
      ) : (
        <div className="w-5 h-5 rounded-full bg-purple-500/20 border border-purple-500/30 flex items-center justify-center text-[8px] font-bold text-purple-400">
          {initials}
        </div>
      )}
      <span>
        {reviewLabel} · {nextLabel}
      </span>
    </div>
  )
}
