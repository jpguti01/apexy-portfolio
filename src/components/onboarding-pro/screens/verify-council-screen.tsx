'use client'

import { useEffect, useState } from 'react'
import { Check, Loader2, Sparkles } from 'lucide-react'
import { ProScreenShell } from '../pro-screen-shell'
import type { Council, ProForm } from '../types'

interface Props {
  form: ProForm
  setField: <K extends keyof ProForm>(k: K, v: ProForm[K]) => void
  onNext: () => void
  onBack: () => void
}

const COUNCILS: Array<{ key: Council; sub: string }> = [
  { key: 'CRN',   sub: 'Nutri' },
  { key: 'CREF',  sub: 'Personal' },
  { key: 'CRM',   sub: 'Médico' },
  { key: 'OUTRO', sub: 'Coach+' },
]

const TERMINAL_STEPS = [
  { label: 'Conectando ao CRN-3 (SP)',     ms: 400 },
  { label: 'Buscando registro 12.345',     ms: 800 },
  { label: 'Validando situação ativa',     ms: 1200 },
  { label: 'Importando foto + bio',         ms: 1600 },
  { label: 'Verificando antecedentes éticos', ms: 2100 },
]

export function ProVerifyCouncilScreen({ form, setField, onNext, onBack }: Props) {
  return (
    <ProScreenShell
      step={2}
      totalSteps={5}
      onBack={onBack}
      leftPanel={<TerminalDemo />}
      rightPanel={<VerifyForm form={form} setField={setField} onNext={onNext} />}
    />
  )
}

function TerminalDemo() {
  const [shownCount, setShownCount] = useState(0)
  const [showCard, setShowCard] = useState(false)

  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = []
    TERMINAL_STEPS.forEach((s, i) => {
      timers.push(setTimeout(() => setShownCount(i + 1), s.ms))
    })
    timers.push(setTimeout(() => setShowCard(true), 2400))
    return () => timers.forEach(clearTimeout)
  }, [])

  return (
    <div className="relative z-10 w-full max-w-md mt-8">
      <div className="bg-[var(--material-card)] border border-[var(--color-border)] rounded-card p-5 font-mono text-xs space-y-2.5">
        <p className="text-text-muted">$ apex verify --crn 12345-3</p>
        <ul className="space-y-1.5">
          {TERMINAL_STEPS.map((s, i) => {
            const done = i < shownCount
            const active = i === shownCount - 1 && !showCard
            return (
              <li key={s.label} className="flex items-center gap-2 text-[11px]">
                {done ? (
                  <span
                    className="w-3.5 h-3.5 rounded-full flex items-center justify-center flex-shrink-0"
                    style={{ background: 'var(--color-primary)' }}
                  >
                    <Check size={9} className="text-on-primary" strokeWidth={3} />
                  </span>
                ) : (
                  <span className="w-3.5 h-3.5 rounded-full border border-[var(--color-border)] flex-shrink-0" />
                )}
                <span className={done ? 'text-text-primary' : 'text-text-muted/60'}>
                  {s.label}
                </span>
                {active && <Loader2 size={10} className="ml-auto animate-spin text-brand-primary" />}
                {done && <span className="ml-auto text-[9px] text-text-muted/60">{((i + 1) * 0.4).toFixed(1)}s</span>}
              </li>
            )
          })}
        </ul>

        {showCard && (
          <div className="mt-4 p-3 rounded-input bg-brand-primary-soft-10 border border-brand-primary-soft-30 flex items-center gap-3">
            <span
              className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 font-syne font-extrabold text-on-primary text-xs"
              style={{ background: 'var(--color-primary)' }}
            >
              MS
            </span>
            <div className="flex-1 min-w-0">
              <p className="text-text-primary text-sm font-semibold not-italic font-sans">Marina Silva</p>
              <p className="text-[10px] text-text-muted">CRN-3 12.345 · Nutricionista · Ativa desde 2018</p>
            </div>
            <span className="text-[9px] font-syne font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-brand-primary text-on-primary flex items-center gap-1">
              <Check size={9} strokeWidth={3} />
              Verificado
            </span>
          </div>
        )}
      </div>
    </div>
  )
}

function VerifyForm({
  form,
  setField,
  onNext,
}: {
  form: ProForm
  setField: <K extends keyof ProForm>(k: K, v: ProForm[K]) => void
  onNext: () => void
}) {
  const canContinue = form.council_region.trim().length > 0 && form.council_number.trim().length > 0

  return (
    <div className="max-w-md">
      <p className="label-uppercase font-syne text-[10px] font-bold text-text-muted mb-2">
        Passo 2 de 5 · Verificação
      </p>
      <h2 className="font-syne font-extrabold text-text-primary text-[28px] md:text-[34px] leading-[1.05]">
        Vamos checar
        <br />
        seu registro
      </h2>
      <p className="text-sm text-text-muted mt-3 leading-relaxed">
        Conectamos direto com CRN/CREF/CRM. Em 3 segundos você está validado.
      </p>

      <div className="mt-8 space-y-5">
        {/* Conselho */}
        <div>
          <label className="label-uppercase font-syne text-[10px] font-bold text-text-muted mb-2 block">
            Conselho
          </label>
          <div className="grid grid-cols-4 gap-2">
            {COUNCILS.map((c) => {
              const active = form.council === c.key
              return (
                <button
                  key={c.key}
                  type="button"
                  onClick={() => setField('council', c.key)}
                  className={
                    'flex flex-col items-center gap-0.5 px-2 py-2.5 rounded-card border transition-colors ' +
                    (active
                      ? 'bg-brand-primary-soft-10 border-brand-primary text-brand-primary'
                      : 'bg-[var(--material-control)] border-[var(--color-border)] text-text-muted hover:text-text-primary')
                  }
                >
                  <span className="font-syne text-sm font-extrabold">{c.key}</span>
                  <span className="text-[10px] opacity-80">{c.sub}</span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Região + Número */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label-uppercase font-syne text-[10px] font-bold text-text-muted mb-2 block">
              Região
            </label>
            <input
              value={form.council_region}
              onChange={(e) => setField('council_region', e.target.value)}
              placeholder="SP - 3"
              className="w-full bg-[var(--material-control)] border border-[var(--color-border)] rounded-input px-3 py-2.5 text-sm text-text-primary outline-none focus:border-brand-primary-soft-50"
            />
          </div>
          <div>
            <label className="label-uppercase font-syne text-[10px] font-bold text-text-muted mb-2 block">
              Número
            </label>
            <div className="relative">
              <input
                value={form.council_number}
                onChange={(e) => setField('council_number', e.target.value)}
                placeholder="12345"
                className="w-full bg-[var(--material-control)] border border-[var(--color-border)] rounded-input px-3 py-2.5 pr-12 text-sm text-text-primary outline-none focus:border-brand-primary-soft-50"
              />
              {form.council_number.length >= 4 && (
                <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[9px] font-syne font-bold text-brand-primary bg-brand-primary-soft-15 px-1.5 py-0.5 rounded-full">
                  OK
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-start gap-2 p-3 rounded-input bg-brand-primary-soft-5 border border-brand-primary-soft-20">
          <Sparkles className="size-4 shrink-0 text-brand-primary" />
          <p className="text-xs text-text-primary/85 leading-relaxed">
            <span className="font-semibold">Auto-fill ativo:</span> importamos foto, bio, especialidade e ano de formação do conselho.
          </p>
        </div>
      </div>

      <div className="mt-10 flex justify-end">
        <button
          type="button"
          onClick={() => {
            setField('verified', true)
            onNext()
          }}
          disabled={!canContinue}
          className="apex-cta-pill apex-cta-pill-primary disabled:opacity-50"
        >
          Continuar →
        </button>
      </div>
    </div>
  )
}
