import Link from 'next/link'
import {
  ArrowRight,
  BadgeCheck,
  CalendarClock,
  MessageCircle,
  Sparkles,
  UserRoundSearch,
} from 'lucide-react'
import type { SpecialistContext } from '@/lib/specialist/data'

interface Props {
  context: SpecialistContext
  variant: 'full' | 'hero' | 'compact'
}

const SPECIALTY_LABEL: Record<string, string> = {
  nutricionista: 'Nutricionista',
  personal_trainer: 'Personal trainer',
  medico: 'Médico',
  psicologo: 'Psicólogo',
  fisioterapeuta: 'Fisioterapeuta',
}

const WEEKDAY_SHORT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'] as const
const MONTH_SHORT = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'] as const

function appointmentDateLabel(appt: NonNullable<SpecialistContext['nextAppointment']>): string {
  const d = new Date(`${appt.date}T12:00:00`)
  return `${WEEKDAY_SHORT[d.getDay()]}, ${d.getDate()} ${MONTH_SHORT[d.getMonth()]}`
}

function appointmentStatusLabel(status: string): string {
  const labels: Record<string, string> = {
    confirmed: 'Confirmada',
    aguardando_pagamento: 'Aguardando pagamento',
    pre_reservado: 'Pré-reservada',
  }
  return labels[status] ?? 'Agendada'
}

export function SpecialistPanel({ context: ctx, variant }: Props) {
  if (variant === 'compact') return <CompactVariant ctx={ctx} />
  if (variant === 'hero') return <HeroVariant ctx={ctx} />
  return <FullVariant ctx={ctx} />
}

function specialtyLabel(value: string | null | undefined): string {
  if (!value) return 'Especialista'
  return SPECIALTY_LABEL[value] ?? value.replaceAll('_', ' ')
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase() || 'E'
}

function preferredName(name: string): string {
  const parts = name.split(' ').filter(Boolean)
  const first = parts[0]?.replace(/[.]/g, '').toLowerCase()
  return first === 'dr' || first === 'dra' ? parts[1] ?? parts[0] ?? 'especialista' : parts[0] ?? 'especialista'
}

function Avatar({ url, name, size }: { url: string | null; name: string; size: number }) {
  if (url) {
    return (
      <img
        src={url}
        alt={name}
        width={size}
        height={size}
        className="rounded-full object-cover flex-shrink-0"
        style={{ width: size, height: size }}
      />
    )
  }
  return (
    <div
      className="rounded-full bg-purple-500/20 border border-purple-500/30 flex items-center justify-center text-purple-300 font-syne font-bold flex-shrink-0"
      style={{ width: size, height: size, fontSize: size * 0.35 }}
    >
      {getInitials(name)}
    </div>
  )
}

function FullVariant({ ctx }: { ctx: SpecialistContext }) {
  const chat = chatHref(ctx)
  const tags = ctx.doctor.tags.slice(0, 4)
  const appointment = ctx.nextAppointment

  return (
    <div data-design="2.0" className="apex-card p-5 space-y-4">
      <div className="flex items-start gap-4">
        <Avatar url={ctx.doctor.avatarUrl} name={ctx.doctor.name} size={56} />
        <div className="flex-1 min-w-0">
          <p className="font-syne text-lg font-extrabold text-text-primary truncate">
            {ctx.doctor.name}
          </p>
          <p className="text-xs text-text-muted truncate">
            {specialtyLabel(ctx.doctor.specialty)}
            {ctx.doctor.crn ? ` · ${ctx.doctor.crn}` : ''}
          </p>
          {ctx.doctor.tagline && (
            <p className="text-[11px] text-text-faint mt-1 line-clamp-2">
              {ctx.doctor.tagline}
            </p>
          )}
        </div>
      </div>

      {tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {tags.map((tag) => (
            <span
              key={tag.slug}
              className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] text-text-muted"
            >
              <span className="mr-1 inline-block size-1.5 rounded-full bg-current opacity-70" aria-hidden />
              {tag.label}
            </span>
          ))}
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 text-xs">
        <div className="rounded-input border border-[var(--color-border)] bg-[var(--color-bg2)] p-3">
          <p className="text-text-muted text-[10px] uppercase tracking-wide font-bold">
            {appointment ? 'Próxima consulta' : 'Próxima revisão'}
          </p>
          <p className="font-syne text-text-primary mt-1">
            {appointment
              ? `${appointmentDateLabel(appointment)} às ${appointment.time}`
              : ctx.daysUntilNextReview !== null
                ? ctx.daysUntilNextReview <= 0
                  ? 'Hoje'
                  : `Em ${ctx.daysUntilNextReview} dias`
                : '-'}
          </p>
          {appointment && (
            <p className="mt-1 text-[10px] font-semibold text-purple-200">
              {appointmentStatusLabel(appointment.status)}
            </p>
          )}
        </div>
        <div className="rounded-input border border-[var(--color-border)] bg-[var(--color-bg2)] p-3">
          <p className="text-text-muted text-[10px] uppercase tracking-wide font-bold">Consulta este mês</p>
          <p className="font-syne text-text-primary mt-1">
            {ctx.consultationsAvailable}/1 disponível
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <a
          href={chat.href}
          target={chat.external ? '_blank' : undefined}
          rel={chat.external ? 'noopener noreferrer' : undefined}
          className="flex-1 min-w-[140px] inline-flex items-center justify-center gap-2 bg-purple-500 text-app-bg font-syne text-xs font-bold py-2.5 rounded-card hover:opacity-90 transition-opacity"
        >
          <MessageCircle size={14} /> Falar agora
        </a>
        <a
          href={bookingHref(ctx)}
          className="flex-1 min-w-[140px] inline-flex items-center justify-center gap-2 bg-app-bg3 border border-border-strong text-text-primary font-syne text-xs font-bold py-2.5 rounded-card hover:border-white/20 transition-colors"
        >
          <CalendarClock size={14} /> Agendar consulta
        </a>
      </div>
    </div>
  )
}

function bookingHref(_ctx: SpecialistContext): string {
  return '/agendar'
}

function chatHref(ctx: SpecialistContext): { href: string; external: boolean } {
  const phone = (ctx.doctor.phone ?? '').replace(/\D/g, '')
  if (phone.length < 10) return { href: '/suporte', external: false }
  const intl = phone.startsWith('55') ? phone : `55${phone}`
  const text = encodeURIComponent(
    `Olá ${preferredName(ctx.doctor.name)}! Sou seu paciente Master no Apexy.`,
  )
  return { href: `https://wa.me/${intl}?text=${text}`, external: true }
}

function HeroVariant({ ctx }: { ctx: SpecialistContext }) {
  const agendarHref = bookingHref(ctx)
  const chat = chatHref(ctx)
  const tags = ctx.doctor.tags.slice(0, 5)
  const appointment = ctx.nextAppointment

  return (
    <div data-design="2.0" className="bg-gradient-to-br from-purple-500/20 via-purple-500/10 to-purple-500/5 border border-purple-500/40 rounded-cardLg p-7 relative overflow-hidden shadow-[0_8px_32px_-12px_rgba(168,85,247,0.35)]">
      <div className="flex items-start gap-4 relative z-10">
        <Avatar url={ctx.doctor.avatarUrl} name={ctx.doctor.name} size={72} />
        <div className="flex-1 min-w-0">
          <p className="text-[10px] uppercase tracking-widest text-purple-300/80 font-syne font-bold mb-1">
            Seu especialista exclusivo
          </p>
          <p className="font-syne text-2xl font-extrabold text-text-primary leading-tight">{ctx.doctor.name}</p>
          <p className="text-sm text-text-muted mt-1">
            {specialtyLabel(ctx.doctor.specialty)}
            {ctx.doctor.crn ? ` · ${ctx.doctor.crn}` : ''}
          </p>
          {ctx.doctor.tagline && (
            <p className="text-xs text-text-faint mt-2 line-clamp-2">{ctx.doctor.tagline}</p>
          )}
        </div>
        <span className="font-syne text-[10px] font-bold tracking-widest px-3 py-1.5 rounded-full bg-purple-500 text-app-bg shadow-md">
          MASTER
        </span>
      </div>

      {tags.length > 0 && (
        <div className="mt-5 flex flex-wrap gap-1.5">
          {tags.map((tag) => (
            <span
              key={tag.slug}
              className="rounded-full border border-purple-300/20 bg-purple-400/[0.08] px-2.5 py-1 text-[11px] text-purple-100"
            >
              <span className="mr-1 inline-block size-1.5 rounded-full bg-current opacity-70" aria-hidden />
              {tag.label}
            </span>
          ))}
        </div>
      )}

      <div className="mt-6 grid grid-cols-2 gap-3 text-xs relative z-10">
        <div className="rounded-input border border-purple-500/25 bg-purple-500/5 p-3.5">
          <p className="text-text-muted text-[10px] uppercase tracking-wide font-bold">
            {appointment ? 'Próxima consulta' : 'Próxima revisão'}
          </p>
          <p className="font-syne text-text-primary mt-1 text-sm font-bold">
            {appointment
              ? `${appointmentDateLabel(appointment)} às ${appointment.time}`
              : ctx.daysUntilNextReview !== null && ctx.daysUntilNextReview > 0
                ? `Em ${ctx.daysUntilNextReview} dias`
                : 'Revisão pendente'}
          </p>
          {appointment && (
            <p className="mt-1 text-[10px] font-semibold text-purple-200">
              {appointmentStatusLabel(appointment.status)}
            </p>
          )}
        </div>
        <div className="rounded-input border border-purple-500/25 bg-purple-500/5 p-3.5">
          <p className="text-text-muted text-[10px] uppercase tracking-wide font-bold">Consulta inclusa</p>
          <p className="font-syne text-text-primary mt-1 text-sm font-bold">
            {ctx.consultationsAvailable}/1 disponível
          </p>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap gap-3 relative z-10">
        <a
          href={chat.href}
          target={chat.external ? '_blank' : undefined}
          rel={chat.external ? 'noopener noreferrer' : undefined}
          className="flex-1 min-w-[180px] inline-flex items-center justify-center gap-2 bg-purple-500 text-app-bg font-syne text-xs font-bold py-3 rounded-card hover:opacity-90 transition-opacity shadow-md"
        >
          <MessageCircle size={16} /> Falar com {preferredName(ctx.doctor.name)}
        </a>
        <a
          href={agendarHref}
          className="inline-flex items-center justify-center gap-2 px-5 bg-app-bg3 border border-border-strong text-text-primary font-syne text-xs font-bold py-3 rounded-card hover:border-purple-500/40 hover:bg-purple-500/5 transition-colors"
        >
          <CalendarClock size={16} /> Agendar consulta
        </a>
      </div>
      <div className="mt-3 relative z-10 text-center">
        <a
          href="/conta/trocar-especialista"
          className="text-[11px] text-text-muted hover:text-purple-300 underline-offset-2 hover:underline transition-colors"
        >
          Trocar de especialista
        </a>
      </div>
    </div>
  )
}

function CompactVariant({ ctx }: { ctx: SpecialistContext }) {
  const chat = chatHref(ctx)
  const tags = ctx.doctor.tags.slice(0, 3)
  const profileHref = '/especialistas#especialista'
  const appointment = ctx.nextAppointment

  return (
    <section
      data-design="2.0"
      className="relative overflow-hidden rounded-[28px] border border-purple-400/25 bg-[linear-gradient(135deg,rgba(168,85,247,0.18),rgba(12,12,14,0.96)_46%,rgba(212,245,106,0.10))] p-[1px] shadow-[0_18px_60px_-34px_rgba(168,85,247,0.75)]"
    >
      <div className="rounded-[27px] bg-app-bg/72 px-4 py-4 backdrop-blur-xl sm:px-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <Link href={profileHref} className="flex min-w-0 flex-1 items-center gap-3">
            <div className="relative flex-shrink-0">
              <div className="rounded-full border border-purple-300/40 p-1">
                <Avatar url={ctx.doctor.avatarUrl} name={ctx.doctor.name} size={56} />
              </div>
              <span className="absolute -right-1 -bottom-1 grid h-6 w-6 place-items-center rounded-full border border-app-bg bg-brand-primary text-app-bg shadow-lg">
                <BadgeCheck size={13} strokeWidth={2.6} />
              </span>
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full border border-purple-300/25 bg-purple-400/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-purple-200">
                  <Sparkles size={10} />
                  Selecionado para você
                </span>
                {ctx.doctor.crn && (
                  <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-text-faint">
                    {ctx.doctor.crn}
                  </span>
                )}
              </div>

              <p className="mt-1 truncate font-syne text-base font-extrabold leading-tight text-text-primary sm:text-lg">
                {ctx.doctor.name}
              </p>

              <div className="mt-2 flex max-w-full flex-wrap gap-1.5">
                <span className="rounded-full bg-white/[0.08] px-2.5 py-1 text-[11px] font-semibold text-text-primary">
                  {specialtyLabel(ctx.doctor.specialty)}
                </span>
                {tags.map((tag) => (
                  <span
                    key={tag.slug}
                    className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] text-text-muted"
                  >
                    <span className="mr-1 inline-block size-1.5 rounded-full bg-current opacity-70" aria-hidden />
                    {tag.label}
                  </span>
                ))}
              </div>

              <p className="mt-2 line-clamp-1 text-xs text-text-muted">
                {appointment
                  ? `Consulta marcada: ${appointmentDateLabel(appointment)} às ${appointment.time}`
                  : ctx.doctor.tagline ?? ctx.lastActivity.label ?? 'Acompanhamento humano conectado ao seu plano.'}
              </p>
            </div>
          </Link>

          <div className="grid grid-cols-3 gap-2 sm:w-[230px] sm:flex-shrink-0">
            <a
              href={chat.href}
              target={chat.external ? '_blank' : undefined}
              rel={chat.external ? 'noopener noreferrer' : undefined}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full border border-purple-300/30 bg-purple-400/10 px-3 font-syne text-[11px] font-bold uppercase tracking-[0.08em] text-purple-200 transition-colors hover:bg-purple-400/18"
            >
              <MessageCircle size={13} />
              Chat
            </a>
            <a
              href={bookingHref(ctx)}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-brand-primary px-3 font-syne text-[11px] font-bold uppercase tracking-[0.08em] text-app-bg transition-opacity hover:opacity-90"
            >
              <CalendarClock size={13} />
              Agendar
            </a>
            <Link
              href="/conta/trocar-especialista"
              className="inline-flex h-10 items-center justify-center gap-1 rounded-full border border-white/10 bg-white/5 px-3 font-syne text-[11px] font-bold uppercase tracking-[0.08em] text-text-muted transition-colors hover:border-purple-300/30 hover:text-purple-200"
            >
              Trocar
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}

export function SpecialistEmptyState() {
  return (
    <div
      data-design="2.0"
      className="relative overflow-hidden rounded-[28px] border border-purple-400/25 bg-[linear-gradient(135deg,rgba(168,85,247,0.18),rgba(12,12,14,0.96)_54%,rgba(212,245,106,0.10))] p-5"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="grid h-14 w-14 flex-shrink-0 place-items-center rounded-2xl border border-purple-300/30 bg-purple-400/10 text-purple-200">
          <UserRoundSearch size={24} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="inline-flex items-center gap-1 rounded-full border border-purple-300/25 bg-purple-400/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-purple-200">
            <Sparkles size={10} />
            Escolha guiada
          </p>
          <p className="mt-2 font-syne text-lg font-extrabold leading-tight text-text-primary">
            Selecione seu especialista
          </p>
          <p className="mt-1 text-xs text-text-muted">
            Veja foto, nome, especialidades e escolha quem vai acompanhar sua jornada.
          </p>
        </div>
      </div>
      <Link
        href="/conta/escolher-especialista"
        className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full bg-brand-primary px-4 py-3 font-syne text-xs font-bold uppercase tracking-[0.08em] text-app-bg transition-opacity hover:opacity-90 sm:w-auto"
      >
        Escolher agora <ArrowRight size={14} />
      </Link>
    </div>
  )
}
