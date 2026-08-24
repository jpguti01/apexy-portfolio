'use client'

import Link from 'next/link'
import { CheckCircle2, Wallet, Sparkles, Globe } from 'lucide-react'
import { ProScreenShell } from '../pro-screen-shell'

interface Props {
  onNext: () => void
}

const BENEFITS = [
  { icon: CheckCircle2, label: 'Verificação automática do conselho', sub: 'CRN, CREF, CRM ou outro' },
  { icon: Wallet,       label: 'Stripe Connect · cobrança em 1 dia',  sub: 'Receba direto na sua conta' },
  { icon: Sparkles,     label: 'IA configurada com seu jeito',         sub: 'Aprende sua voz em 3 conversas' },
  { icon: Globe,        label: 'Listagem no Marketplace público',      sub: 'Novos pacientes via match score' },
]

export function ProWelcomeScreen({ onNext }: Props) {
  return (
    <ProScreenShell
      step={1}
      totalSteps={5}
      hideBack
      leftPanel={<WelcomeHero />}
      rightPanel={<WelcomeRight onNext={onNext} />}
    />
  )
}

function WelcomeHero() {
  return (
    <>
      {/* Lime gradient backdrop */}
      <div
        aria-hidden
        className="absolute inset-0 -z-0"
        style={{
          background: 'linear-gradient(160deg, rgb(var(--color-primary-rgb) / 0.55) 0%, rgb(var(--color-primary-rgb) / 0.18) 50%, transparent 100%)',
        }}
      />
      <div
        aria-hidden
        className="absolute -right-24 -bottom-24 w-72 h-72 rounded-full blur-3xl opacity-40 -z-0"
        style={{ background: 'var(--color-primary)' }}
      />

      <div className="relative z-10 max-w-md">
        <p className="label-uppercase font-syne text-[10px] font-bold text-text-muted mb-6">
          Seja Apex · Profissional
        </p>

        <h1 className="font-syne font-extrabold text-text-primary leading-[0.95] text-[44px] md:text-[64px]">
          Atenda mais.
          <br />
          <span
            className="inline-block"
            style={{
              WebkitTextStroke: '1.5px var(--color-text)',
              WebkitTextFillColor: 'transparent',
            }}
          >
            Trabalhe menos.
          </span>
        </h1>

        <p className="mt-6 text-sm md:text-base text-text-primary/85 max-w-sm leading-relaxed">
          Você atende. O Apex cobra, lembra, monitora, alerta, gera conteúdo, roteia novos pacientes e responde dúvidas básicas no seu lugar.
        </p>

        <div className="mt-10 grid grid-cols-3 gap-4 max-w-sm">
          <Stat value="12.4k" label="Faturamento mediano" />
          <Stat value="47" label="Pacientes ativos médio" />
          <Stat value="5.2h" label="Horas economizadas" />
        </div>
      </div>
    </>
  )
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div>
      <p className="font-syne text-2xl md:text-3xl font-extrabold text-text-primary">
        {value}
      </p>
      <p className="text-[10px] text-text-muted/90 mt-0.5 leading-tight">{label}</p>
    </div>
  )
}

function WelcomeRight({ onNext }: { onNext: () => void }) {
  return (
    <div className="max-w-md">
      <p className="label-uppercase font-syne text-[10px] font-bold text-text-muted mb-2">
        Passo 1 de 5
      </p>
      <h2 className="font-syne font-extrabold text-text-primary text-[28px] md:text-[34px] leading-[1.05]">
        Bem-vinda.
        <br />
        Vamos começar?
      </h2>
      <p className="text-sm text-text-muted mt-3 leading-relaxed">
        5 minutos pra deixar seu consultório digital pronto. A primeira consulta paga já no fim da semana.
      </p>

      <ul className="mt-8 space-y-2.5">
        {BENEFITS.map((b) => {
          const Icon = b.icon
          return (
            <li
              key={b.label}
              className="flex items-start gap-3 px-4 py-3 rounded-card border border-[var(--color-border)] bg-[var(--material-card)]"
            >
              <span className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 bg-brand-primary-soft-15">
                <Icon size={13} className="text-brand-primary" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-text-primary leading-tight">{b.label}</p>
                <p className="text-[11px] text-text-muted mt-0.5">{b.sub}</p>
              </div>
            </li>
          )
        })}
      </ul>

      <button
        type="button"
        onClick={onNext}
        className="apex-cta-pill apex-cta-pill-primary mt-8 w-full justify-center text-base"
      >
        Começar cadastro
      </button>

      <p className="mt-4 text-center text-xs text-text-muted">
        Já tem conta?{' '}
        <Link href="/login" className="text-brand-primary hover:underline">
          Entrar
        </Link>
      </p>
    </div>
  )
}
