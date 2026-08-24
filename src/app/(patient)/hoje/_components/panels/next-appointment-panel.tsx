import Link from 'next/link'
import { CalendarClock, Plus } from 'lucide-react'
import type { NextAppointment } from '@/lib/menu/insights'
import { SecondaryPanel } from './secondary-panel'

interface Props {
  data: NextAppointment | null
}

function formatRelative(date: string, time: string): string {
  const dt = new Date(`${date}T${time}:00`)
  const now = new Date()
  const diffMs = dt.getTime() - now.getTime()
  const diffH = Math.floor(diffMs / (1000 * 60 * 60))
  const diffD = Math.floor(diffH / 24)
  if (diffH < 24) return diffH <= 1 ? 'Em menos de 1h' : `Em ${diffH}h`
  if (diffD === 1) return 'Amanhã'
  if (diffD < 7) return `Em ${diffD} dias`
  return dt.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: 'short' })
}

export function NextAppointmentPanel({ data }: Props) {
  if (!data) {
    return (
      <SecondaryPanel actionable>
        <Link href="/agenda" className="block space-y-2">
          <div className="flex items-center gap-2">
            <CalendarClock size={14} className="text-text-muted" />
            <p className="text-[10px] uppercase tracking-[0.14em] font-bold text-text-muted">
              Próxima consulta
            </p>
          </div>
          <p className="font-syne text-base font-bold text-text-primary">
            Nenhuma agendada
          </p>
          <p className="text-[11px] text-brand-primary inline-flex items-center gap-1 hover:underline">
            <Plus size={11} /> Agendar
          </p>
        </Link>
      </SecondaryPanel>
    )
  }

  const { id, date, time } = data
  const relative = formatRelative(date, time)

  return (
    <SecondaryPanel actionable>
      <Link href={id ? `/consulta/${id}` : '/agenda'} className="block space-y-2">
        <div className="flex items-center gap-2">
          <CalendarClock size={14} className="text-brand-primary" />
          <p className="text-[10px] uppercase tracking-[0.14em] font-bold text-text-muted">
            Próxima consulta
          </p>
        </div>
        <p className="font-syne text-base font-bold text-text-primary">{relative}</p>
        <p className="text-[11px] text-text-muted">{time}</p>
      </Link>
    </SecondaryPanel>
  )
}
