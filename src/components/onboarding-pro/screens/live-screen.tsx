'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Activity, Sparkles, Users, Wallet, Play, Globe } from 'lucide-react'
import { ProScreenShell } from '../pro-screen-shell'
import { TourModal } from '../tours/tour-modal'
import { TOURS, TOUR_ORDER, TOUR_ICONS, TOUR_SUB, type Tour } from '../tours/tour-content'
import type { ProForm } from '../types'

interface Props {
  form: ProForm
  onFinish: () => Promise<void>
}

const MOCK_LEADS = [
  {
    initials: 'LP',
    name: 'Lucas P., 28',
    score: 94,
    summary: 'Hipertrofia · cutting · agora',
    note: 'Acabou de fazer o quiz',
    rgb: 'var(--color-primary-rgb)',
  },
  {
    initials: 'BN',
    name: 'Beatriz N., 31',
    score: 91,
    summary: 'Atleta amadora · 5min',
    note: 'Veio do top de PE',
    rgb: '245 135 74',
  },
  {
    initials: 'FT',
    name: 'Felipe T., 35',
    score: 89,
    summary: 'Sobrepeso tipo 2 · 7min',
    note: 'Está ouvindo seu áudio',
    rgb: '181 124 245',
  },
] as const

const COMPLETED_LS_KEY = 'apex-pro-tours-completed'

function loadCompletedTours(): Set<Tour['id']> {
  if (typeof window === 'undefined') return new Set()
  try {
    const raw = localStorage.getItem(COMPLETED_LS_KEY)
    if (!raw) return new Set()
    const arr = JSON.parse(raw)
    if (!Array.isArray(arr)) return new Set()
    return new Set(arr.filter((x): x is Tour['id'] => typeof x === 'string'))
  } catch {
    return new Set()
  }
}

function saveCompletedTours(set: Set<Tour['id']>) {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(COMPLETED_LS_KEY, JSON.stringify(Array.from(set)))
  } catch {
    /* storage unavailable */
  }
}

function pixSubtitle(type: ProForm['payout_pix_key_type']): string {
  switch (type) {
    case 'cpf': return 'tipo CPF'
    case 'cnpj': return 'tipo CNPJ'
    case 'email': return 'tipo e-mail'
    case 'phone': return 'tipo telefone'
    case 'random': return 'chave aleatória'
    default: return 'payout mensal'
  }
}

/** Format the live counter so it doesn't grow into ugly territory. */
function formatLiveAge(secs: number): string {
  if (secs < 60) return `${secs} segundos`
  if (secs < 5 * 60) return `${Math.floor(secs / 60)} min`
  return 'alguns minutos'
}

export function ProLiveScreen({ form, onFinish }: Props) {
  const router = useRouter()
  const [secondsLive, setSecondsLive] = useState(12)
  const [finishing, setFinishing] = useState(false)
  const [activeTour, setActiveTour] = useState<Tour | null>(null)
  const [completedTours, setCompletedTours] = useState<Set<Tour['id']>>(new Set())

  // Load completed tours from localStorage on mount
  useEffect(() => {
    setCompletedTours(loadCompletedTours())
  }, [])

  useEffect(() => {
    const t = setInterval(() => setSecondsLive((s) => s + 1), 1000)
    return () => clearInterval(t)
  }, [])

  function openTour(id: Tour['id']) {
    setActiveTour(TOURS[id])
  }

  function closeTour() {
    if (activeTour) {
      setCompletedTours((prev) => {
        const next = new Set(prev).add(activeTour.id)
        saveCompletedTours(next)
        return next
      })
    }
    setActiveTour(null)
  }

  async function handleFinish() {
    setFinishing(true)
    try {
      await onFinish()
      router.push('/dashboard')
    } catch {
      setFinishing(false)
    }
  }

  const firstName = form.display_name || 'Marina'

  return (
    <>
    <ProScreenShell
      step={5}
      totalSteps={5}
      fullBleed
      hideBack
      leftPanel={null}
      rightPanel={
        <div className="space-y-8 mt-6">
          {/* Hero */}
          <section
            className="relative overflow-hidden rounded-cardLg p-8 md:p-10 border border-brand-primary-soft-30"
            style={{
              background: 'linear-gradient(135deg, rgb(var(--color-primary-rgb) / 0.20) 0%, rgb(var(--color-primary-rgb) / 0.06) 60%, transparent 100%)',
            }}
          >
            <span className="inline-flex items-center gap-1.5 text-[10px] font-syne font-bold uppercase tracking-wide bg-brand-primary text-on-primary rounded-full px-3 py-1 mb-5">
              <Sparkles size={11} /> Tudo pronto · Está no ar
            </span>
            <h1 className="font-syne font-extrabold text-text-primary text-[40px] md:text-[54px] leading-[0.98]">
              {firstName}, seu Apex
              <br />
              já está atendendo.
            </h1>
            <p className="text-sm md:text-base text-text-muted mt-4 max-w-xl leading-relaxed">
              Seu perfil ficou no ar há {formatLiveAge(secondsLive)}. Já apareceram 3 pacientes potenciais no quiz de matching. Bora explorar o painel?
            </p>
          </section>

          {/* 4 KPIs */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <KpiTile icon={Globe}    label="No marketplace"      value="Ativo"      sub={`há ${secondsLive < 60 ? `${secondsLive}s` : formatLiveAge(secondsLive)}`} accent />
            <KpiTile icon={Users}    label="Pacientes elegíveis" value="847"        sub="em SP · agora" />
            <KpiTile icon={Activity} label="Match score médio"   value="78%"        sub="top 16% da categoria" />
            <KpiTile icon={Wallet}   label="PIX recebimento"     value="Cadastrado" sub={pixSubtitle(form.payout_pix_key_type)} />
          </div>

          {/* Leads */}
          <section className="bg-[var(--material-card)] border border-[var(--color-border)] rounded-card overflow-hidden">
            <header className="flex items-center justify-between px-5 py-3 border-b border-[var(--color-border)]">
              <p className="label-uppercase font-syne text-[10px] font-bold text-text-muted">
                Primeiros pacientes potenciais
              </p>
              <span className="text-[10px] font-syne font-bold uppercase tracking-wide bg-brand-primary text-on-primary rounded-full px-2 py-0.5">
                3 NOVOS
              </span>
            </header>
            <ul className="divide-y divide-[var(--color-hairline)]">
              {MOCK_LEADS.map((lead) => (
                <li key={lead.initials} className="px-5 py-3 flex items-center gap-3">
                  <span
                    className="w-9 h-9 rounded-full flex items-center justify-center font-syne font-bold text-on-primary text-xs flex-shrink-0"
                    style={{ background: `rgb(${lead.rgb})` }}
                  >
                    {lead.initials}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-medium text-text-primary">{lead.name}</p>
                      <span
                        className="text-[9px] font-syne font-bold uppercase tracking-wider rounded-full px-1.5 py-0.5"
                        style={{
                          background: `rgb(${lead.rgb} / 0.15)`,
                          color: `rgb(${lead.rgb})`,
                        }}
                      >
                        {lead.score}% match
                      </span>
                    </div>
                    <p className="text-[11px] text-text-muted mt-0.5">
                      {lead.summary} · <span className="text-text-primary/70">{lead.note}</span>
                    </p>
                  </div>
                  <button
                    type="button"
                    className="apex-cta-pill apex-cta-pill-primary text-xs flex-shrink-0"
                  >
                    Oferecer 15min
                  </button>
                </li>
              ))}
            </ul>
          </section>

          {/* Tour */}
          <section>
            <div className="flex items-center justify-between mb-3">
              <p className="label-uppercase font-syne text-[10px] font-bold text-text-muted">
                Faça um tour · 4 minutos
              </p>
              {completedTours.size > 0 && (
                <p className="text-[10px] text-brand-primary font-mono">
                  {completedTours.size}/{TOUR_ORDER.length} completos
                </p>
              )}
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {TOUR_ORDER.map((tourId) => {
                const tour = TOURS[tourId]
                const Icon = TOUR_ICONS[tourId]
                const completed = completedTours.has(tourId)
                return (
                  <button
                    key={tourId}
                    type="button"
                    onClick={() => openTour(tourId)}
                    className={
                      'text-left rounded-card p-4 transition-colors border ' +
                      (completed
                        ? 'bg-brand-primary-soft-5 border-brand-primary-soft-30'
                        : 'bg-[var(--material-card)] border-[var(--color-border)] hover:border-brand-primary-soft-40 hover:bg-[var(--material-card-hover)]')
                    }
                  >
                    <span className="w-7 h-7 rounded-full flex items-center justify-center bg-brand-primary-soft-15 mb-3 relative">
                      <Icon size={13} className="text-brand-primary" />
                      {completed && (
                        <span className="absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full bg-brand-primary flex items-center justify-center">
                          <svg width="6" height="6" viewBox="0 0 24 24" fill="none" stroke="var(--on-primary)" strokeWidth="4">
                            <polyline points="20 6 9 17 4 12" />
                          </svg>
                        </span>
                      )}
                    </span>
                    <p className="font-syne font-bold text-sm text-text-primary leading-tight">
                      {tour.label}
                    </p>
                    <p className="text-[10px] text-text-muted mt-0.5">{TOUR_SUB[tourId]}</p>
                    <p className="text-[10px] text-brand-primary mt-2 inline-flex items-center gap-1">
                      <Play size={9} fill="currentColor" />
                      {completed ? 'Revisar' : `${tour.durationSec}s`}
                    </p>
                  </button>
                )
              })}
            </div>
          </section>

          {/* Finish */}
          <div className="flex flex-col md:flex-row gap-3 justify-end pt-4 border-t border-[var(--color-hairline)]">
            <button
              type="button"
              onClick={handleFinish}
              disabled={finishing}
              className="apex-cta-pill apex-cta-pill-primary disabled:opacity-50"
            >
              {finishing ? 'Ativando…' : 'Ir pro Dashboard →'}
            </button>
          </div>
        </div>
      }
    />
    <TourModal tour={activeTour} onClose={closeTour} />
    </>
  )
}

function KpiTile({
  icon: Icon,
  label,
  value,
  sub,
  accent = false,
}: {
  icon: typeof Activity
  label: string
  value: string
  sub: string
  accent?: boolean
}) {
  return (
    <div className="bg-[var(--material-card)] border border-[var(--color-border)] rounded-card p-4">
      <div className="flex items-center gap-2 mb-2">
        <span
          className={
            'w-2 h-2 rounded-full ' + (accent ? 'bg-brand-primary animate-pulse' : 'bg-text-muted/50')
          }
        />
        <p className="label-uppercase font-syne text-[9px] font-bold text-text-muted">{label}</p>
        <Icon size={11} className="text-text-muted ml-auto" />
      </div>
      <p className="font-syne text-2xl font-extrabold text-text-primary">
        {value}
      </p>
      <p className="text-[10px] text-text-muted mt-1">{sub}</p>
    </div>
  )
}
