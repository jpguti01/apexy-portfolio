import { Dumbbell, Clock, Calendar } from 'lucide-react'
import { formatDuration } from '../_lib/stats'

interface Workout {
  id: string
  title: string
  duration_min: number | null
  date: string
  completed_at: string
}

interface Props {
  workouts: Workout[]
}

const MONTHS_PT_SHORT = ['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez']

function formatDate(dateStr: string): string {
  const d = new Date(dateStr + 'T00:00:00')
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const diff = Math.floor((today.getTime() - d.getTime()) / 86_400_000)
  if (diff === 0) return 'Hoje'
  if (diff === 1) return 'Ontem'
  if (diff < 7) return `${diff} dias atrás`
  return `${d.getDate()} ${MONTHS_PT_SHORT[d.getMonth()]}`
}

export function TreinosTab({ workouts }: Props) {
  if (workouts.length === 0) {
    return (
      <div className="bg-[var(--material-card)] border border-[var(--color-border)] rounded-2xl p-8 text-center">
        <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-[var(--material-control)] flex items-center justify-center">
          <Dumbbell size={20} className="text-text-muted" />
        </div>
        <p className="font-syne font-bold text-text-primary mb-1">Nenhum treino registrado</p>
        <p className="text-xs text-text-muted">Comece a registrar seus treinos para acompanhar sua evolução.</p>
      </div>
    )
  }

  // Group by date
  const grouped = new Map<string, Workout[]>()
  for (const w of workouts) {
    const list = grouped.get(w.date) ?? []
    list.push(w)
    grouped.set(w.date, list)
  }

  return (
    <div className="space-y-3">
      {[...grouped.entries()].map(([date, items]) => (
        <div key={date}>
          <p className="text-[10px] text-text-muted/70 tracking-widest uppercase mb-2 px-1">
            {formatDate(date)}
          </p>
          <div className="space-y-2">
            {items.map(w => (
              <div
                key={w.id}
                className="bg-[var(--material-card)] border border-[var(--color-border)] rounded-2xl p-4 flex items-center gap-3"
              >
                <div className="w-11 h-11 rounded-xl bg-brand-primary-soft-10 border border-brand-primary-soft-30 flex items-center justify-center flex-shrink-0">
                  <Dumbbell size={18} className="text-brand-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-text-primary text-sm truncate">{w.title}</p>
                  <div className="flex items-center gap-3 mt-1 text-[11px] text-text-muted">
                    {w.duration_min != null && w.duration_min > 0 && (
                      <span className="flex items-center gap-1">
                        <Clock size={10} /> {formatDuration(w.duration_min)}
                      </span>
                    )}
                    <span className="flex items-center gap-1">
                      <Calendar size={10} /> {new Date(w.completed_at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
