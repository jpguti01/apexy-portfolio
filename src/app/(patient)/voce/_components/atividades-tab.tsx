import { Activity, Droplets, Heart, Moon } from 'lucide-react'

interface Checkin {
  id: string
  date: string
  weight_kg: number | null
  sleep_hours: number | null
  trained: boolean | null
  mood: number | null
  water_ml: number | null
}

interface Props {
  checkins: Checkin[]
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

const MOOD_TOKEN: Record<number, string> = {
  1: 'BAIXO',
  2: 'BAIXO',
  3: 'OK',
  4: 'BOM',
  5: 'FORTE',
}

export function AtividadesTab({ checkins }: Props) {
  if (checkins.length === 0) {
    return (
      <div className="bg-[var(--material-card)] border border-[var(--color-border)] rounded-2xl p-8 text-center">
        <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-[var(--material-control)] flex items-center justify-center">
          <Activity size={20} className="text-text-muted" />
        </div>
        <p className="font-syne font-bold text-text-primary mb-1">Sem atividades ainda</p>
        <p className="text-xs text-text-muted">Faça seu primeiro check-in para começar.</p>
      </div>
    )
  }

  return (
    <div className="space-y-2">
      {checkins.map(c => (
        <div
          key={c.id}
          className="bg-[var(--material-card)] border border-[var(--color-border)] rounded-2xl p-4"
        >
          <div className="flex items-center justify-between mb-2">
            <p className="text-[11px] text-text-muted/80 tracking-wider uppercase">
              {formatDate(c.date)}
            </p>
            {c.mood && MOOD_TOKEN[c.mood] && (
              <span className="text-base">{MOOD_TOKEN[c.mood]}</span>
            )}
          </div>
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            {c.trained != null && (
              <div className="flex items-center gap-1.5 text-[12px]">
                <Activity size={13} className={c.trained ? 'text-brand-primary' : 'text-text-muted'} />
                <span className={c.trained ? 'text-text-primary' : 'text-text-muted'}>
                  {c.trained ? 'Treinou' : 'Sem treino'}
                </span>
              </div>
            )}
            {c.weight_kg != null && (
              <div className="flex items-center gap-1.5 text-[12px]">
                <Heart size={13} className="text-[#9cc84a]" />
                <span className="text-text-primary numeric">{c.weight_kg.toFixed(1)} kg</span>
              </div>
            )}
            {c.sleep_hours != null && (
              <div className="flex items-center gap-1.5 text-[12px]">
                <Moon size={13} className="text-purple-400" />
                <span className="text-text-primary numeric">{c.sleep_hours}h</span>
              </div>
            )}
            {(c.water_ml ?? 0) > 0 && (
              <div className="flex items-center gap-1.5 text-[12px]">
                <Droplets size={13} className="text-brand-primary" />
                <span className="text-text-primary numeric">{c.water_ml}ml</span>
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  )
}
