import Link from 'next/link'
import { AlertCircle, ArrowRight, CalendarClock } from 'lucide-react'
import type { NextAppointment } from '@/lib/menu/insights'

interface Props {
  data: NextAppointment | null
}

const TYPE_LABEL: Record<NextAppointment['type'], string> = {
  primeira_consulta: 'Primeira consulta',
  retorno: 'Retorno',
  reagendamento: 'Reagendamento',
}

const STATUS_LABEL: Record<NextAppointment['status'], string> = {
  confirmed: 'Confirmada',
  aguardando_pagamento: 'Aguarda pagamento',
  pre_reservado: 'Pré-reservada',
}

const STATUS_COLOR: Record<NextAppointment['status'], string> = {
  confirmed: 'border-brand-primary/25 bg-brand-primary/[0.08] text-brand-primary',
  aguardando_pagamento: 'border-brand-orange/25 bg-brand-orange/[0.08] text-brand-orange',
  pre_reservado: 'border-[var(--color-border)] bg-[var(--material-control)] text-text-muted',
}

function formatRelative(date: string, time: string): { label: string; sub: string } {
  const dt = new Date(`${date}T${time}:00`)
  const now = new Date()
  const diffMs = dt.getTime() - now.getTime()
  const diffH = Math.floor(diffMs / (1000 * 60 * 60))
  const diffD = Math.floor(diffH / 24)
  const dayLabel = dt.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: 'short' })
  const sub = `${dayLabel} · ${time}`
  if (diffH < 24) return { label: diffH <= 1 ? 'Em menos de 1h' : `Em ${diffH}h`, sub }
  if (diffD === 1) return { label: 'Amanhã', sub }
  if (diffD < 7) return { label: `Em ${diffD} dias`, sub }
  return { label: sub, sub: dt.toLocaleDateString('pt-BR', { weekday: 'long' }) }
}

export function NextAppointmentCard({ data }: Props) {
  if (!data) {
    return (
      <Link href="/especialistas#consultas" className="apex-card apex-card-interactive group block p-5">
        <div className="flex items-center gap-3">
          <div className="apex-icon-tile">
            <CalendarClock size={18} className="text-text-muted group-hover:text-brand-primary" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="label-caps text-text-muted">Próxima consulta</p>
            <p className="mt-0.5 font-syne text-sm font-semibold text-text-primary">
              Nenhuma agendada
            </p>
            <p className="mt-1 text-[11.5px] text-text-muted">
              Agende uma sessão com um profissional Apexy.
            </p>
          </div>
          <ArrowRight size={16} className="text-text-muted transition-colors group-hover:text-brand-primary" />
        </div>
      </Link>
    )
  }

  const { label, sub } = formatRelative(data.date, data.time)
  const isPending = data.status !== 'confirmed'

  return (
    <Link href={`/consulta/${data.id}`} className="apex-card apex-card-interactive group block p-5">
      <div className="flex items-start gap-3">
        <div className="apex-icon-tile flex-shrink-0">
          <CalendarClock size={18} className="text-brand-primary" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="label-caps text-text-muted">Próxima consulta</p>
          <p className="mt-1 font-syne text-xl font-extrabold leading-tight text-text-primary">
            {label}
          </p>
          <p className="mt-0.5 text-[11.5px] text-text-muted">{sub}</p>
        </div>
        <ArrowRight size={16} className="mt-1 flex-shrink-0 text-text-muted transition-colors group-hover:text-brand-primary" />
      </div>

      <div className="mt-4 flex items-center justify-between gap-3 border-t border-[var(--color-border)] pt-3">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-text-primary">{data.doctorName}</p>
          <p className="truncate text-[11px] text-text-muted">
            {data.doctorSpecialty ?? TYPE_LABEL[data.type]}
          </p>
          {data.doctorSlug && (
            <a
              href={`/nutricionistas/${data.doctorSlug}`}
              onClick={(e) => e.stopPropagation()}
              className="mt-0.5 inline-block text-[10px] text-brand-primary underline hover:opacity-80"
            >
              Ver perfil
            </a>
          )}
        </div>
        <span
          className={`inline-flex flex-shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 font-syne text-[10px] font-bold uppercase tracking-[0.1em] ${STATUS_COLOR[data.status]}`}
        >
          {isPending && <AlertCircle size={10} />}
          {STATUS_LABEL[data.status]}
        </span>
      </div>
    </Link>
  )
}
