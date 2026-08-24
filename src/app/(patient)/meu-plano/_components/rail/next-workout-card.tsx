import Link from 'next/link'
import { ArrowRight, Dumbbell } from 'lucide-react'

interface Props {
  workout: { title: string } | null
}

export function NextWorkoutCard({ workout }: Props) {
  if (!workout) {
    return (
      <div className="apex-card p-4">
        <h3 className="font-syne text-sm font-bold mb-2 flex items-center gap-2">
          <Dumbbell size={14} className="text-brand-primary" />
          Próximo treino
        </h3>
        <p className="text-xs text-text-muted">Sem treino programado hoje.</p>
        <Link
          href="/meu-plano?tab=treino"
          className="mt-3 inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/[0.06] px-3 py-2 font-syne text-xs font-black text-text-primary transition hover:border-brand-primary/40"
        >
          Ver divisão
          <ArrowRight size={14} />
        </Link>
      </div>
    )
  }

  return (
    <div className="apex-card p-4">
      <h3 className="font-syne text-sm font-bold mb-2 flex items-center gap-2">
        <Dumbbell size={14} className="text-brand-primary" />
        Próximo treino
      </h3>
      <p className="text-base font-syne font-extrabold mb-3">{workout.title}</p>
      <Link
        href="/treino"
        className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-2xl bg-brand-primary px-3 py-2 font-syne text-xs font-black text-on-primary transition hover:opacity-90"
      >
        Iniciar treino
        <ArrowRight size={14} />
      </Link>
    </div>
  )
}
