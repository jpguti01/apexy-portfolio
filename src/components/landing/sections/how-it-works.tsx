'use client'

import { useRef } from 'react'
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion'
import { Reveal } from '../primitives/reveal'

/**
 * Como funciona — sticky scrub. Em desktop, a coluna esquerda fica sticky
 * mostrando os 3 step cards (com o ativo destacado), e a direita renderiza
 * o mini-mock visual do passo ativo. O scroll controla qual passo esta
 * ativo via useScroll progress 0→1 mapeado pra index 0/1/2.
 *
 * Em mobile, vira layout linear simples — empilha cada step com seu visual
 * embaixo (sem sticky, sem scrub). Tambem cai pra layout linear se o user
 * preferir reduced-motion.
 */

const STEPS = [
  {
    num: '01 / Verificação',
    title: 'Valide seu perfil profissional',
    body: 'Registro, especialidade, bio, foto, agenda e serviços ficam organizados para o paciente entender rapidamente por que escolher você.',
  },
  {
    num: '02 / Oferta',
    title: 'Crie sua oferta de acompanhamento',
    body: 'Defina preço, disponibilidade, formas de receber e o primeiro fluxo do paciente. A IA ajuda a posicionar sua oferta sem tirar sua autonomia.',
  },
  {
    num: '03 / Atendimento',
    title: 'Atenda pacientes com contexto',
    body: 'Eles chegam com objetivo, rotina e dados iniciais. Você entra na conversa sabendo como ajudar, o que propor e qual próximo passo vender.',
  },
]

export function HowItWorksSection() {
  const containerRef = useRef<HTMLDivElement>(null)
  const prefersReducedMotion = useReducedMotion()

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start start', 'end end'],
  })

  // 0 → 0, 0.33 → 1, 0.66 → 2 — discrete step from progress
  const stepProgress = useTransform(scrollYProgress, [0, 0.33, 0.66, 1], [0, 1, 2, 2])

  return (
    <section
      id="how"
      className="px-6 md:px-12 pt-24 md:pt-36 border-t border-[var(--color-border)]"
    >
      <Reveal>
        <p className="font-syne text-[11px] font-bold uppercase tracking-[0.18em] text-text-muted mb-6">
          Como funciona
        </p>
      </Reveal>
      <Reveal delay={0.05}>
        <h2 className="font-syne font-extrabold text-[36px] md:text-[64px] leading-[0.98]">
          3 passos.{' '}
          <br />
          <span className="text-brand-primary italic font-semibold">5 minutos.</span>
        </h2>
      </Reveal>

      {/* Mobile: stacked simples */}
      <div className="md:hidden mt-12 space-y-4">
        {STEPS.map((step, i) => (
          <Reveal key={step.num} delay={i * 0.08}>
            <article className="rounded-cardLg border border-[var(--color-border)] bg-[var(--material-card)] p-6">
              <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-brand-primary mb-3">
                {step.num}
              </p>
              <h3 className="font-syne font-bold text-xl leading-tight text-text-primary">
                {step.title}
              </h3>
              <p className="mt-3 text-sm text-text-muted leading-relaxed">{step.body}</p>
              <div className="mt-5 rounded-card border border-[var(--color-border)] bg-app-bg p-4">
                <StepVisual index={i} />
              </div>
            </article>
          </Reveal>
        ))}
        <div className="pb-24" />
      </div>

      {/* Desktop: sticky scrub */}
      {prefersReducedMotion ? (
        <div className="hidden md:grid mt-16 grid-cols-2 gap-10 pb-36">
          {STEPS.map((step, i) => (
            <article
              key={step.num}
              className="contents"
            >
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-brand-primary mb-3">
                  {step.num}
                </p>
                <h3 className="font-syne font-bold text-2xl leading-tight text-text-primary">
                  {step.title}
                </h3>
                <p className="mt-3 text-sm text-text-muted leading-relaxed">{step.body}</p>
              </div>
              <div className="rounded-cardLg border border-[var(--color-border)] bg-[var(--material-card)] p-6 min-h-[280px] flex items-center justify-center">
                <StepVisual index={i} />
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div ref={containerRef} className="hidden md:block mt-16 relative h-[260vh]">
          <div className="sticky top-24 grid grid-cols-2 gap-10">
            {/* Lista de steps — todos visiveis, ativo destacado */}
            <div className="flex flex-col gap-4">
              {STEPS.map((step, i) => (
                <StepCard key={step.num} step={step} index={i} stepProgress={stepProgress} />
              ))}
            </div>
            {/* Visual ativo */}
            <div className="rounded-cardLg border border-[var(--color-border)] bg-[var(--material-card)] p-8 min-h-[420px] flex items-center justify-center relative overflow-hidden">
              {STEPS.map((_, i) => (
                <ActiveVisual key={i} index={i} stepProgress={stepProgress} />
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  )
}

function StepCard({
  step,
  index,
  stepProgress,
}: {
  step: (typeof STEPS)[number]
  index: number
  stepProgress: ReturnType<typeof useTransform<number, number>>
}) {
  const opacity = useTransform(stepProgress, (v) => {
    const dist = Math.abs(v - index)
    return dist < 0.5 ? 1 : 0.72
  })
  const borderOpacity = useTransform(stepProgress, (v) => {
    const dist = Math.abs(v - index)
    return dist < 0.5 ? 1 : 0
  })

  return (
    <motion.article
      className="rounded-cardLg border bg-[var(--material-card)] p-6 relative"
      style={{
        opacity,
        borderColor: 'var(--color-border)',
      }}
    >
      <motion.div
        className="absolute inset-0 rounded-cardLg pointer-events-none"
        style={{
          opacity: borderOpacity,
          borderWidth: 1.5,
          borderStyle: 'solid',
          borderColor: 'var(--color-primary)',
          boxShadow: '0 0 0 1px rgb(var(--color-primary-rgb) / 0.2)',
        }}
      />
      <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-brand-primary mb-3">
        {step.num}
      </p>
      <h3 className="font-syne font-bold text-xl leading-tight text-text-primary">
        {step.title}
      </h3>
      <p className="mt-3 text-sm text-text-muted leading-relaxed">{step.body}</p>
    </motion.article>
  )
}

function ActiveVisual({
  index,
  stepProgress,
}: {
  index: number
  stepProgress: ReturnType<typeof useTransform<number, number>>
}) {
  const opacity = useTransform(stepProgress, (v) => {
    const dist = Math.abs(v - index)
    return dist < 0.5 ? 1 : 0
  })

  return (
    <motion.div
      className="absolute inset-0 flex items-center justify-center p-8"
      style={{ opacity }}
    >
      <StepVisual index={index} />
    </motion.div>
  )
}

function StepVisual({ index }: { index: number }) {
  if (index === 0) return <VerifyVisual />
  if (index === 1) return <PricingVisual />
  return <LeadsVisual />
}

function VerifyVisual() {
  return (
    <div className="text-center max-w-xs">
      <p className="font-mono text-[11px] text-text-muted mb-3">$ apex verify --crn 12345-3</p>
      <p className="font-syne font-extrabold text-[42px] text-brand-primary leading-none">
        2.1s
      </p>
      <p className="text-xs text-text-muted mt-2">tempo médio de verificação</p>
      <div className="mt-6 rounded-card bg-[var(--material-control)] border border-brand-primary p-3 flex items-center gap-2.5">
        <span
          className="w-8 h-8 rounded-full grid place-items-center font-syne font-extrabold text-on-primary text-xs"
          style={{
            background: 'linear-gradient(135deg, var(--color-primary), rgb(var(--color-primary-rgb) / 0.6))',
          }}
        >
          MS
        </span>
        <div className="text-left flex-1 min-w-0">
          <p className="text-[12.5px] font-medium text-text-primary">Marina Silva</p>
          <p className="text-[10px] text-text-muted">CRN-3 12.345 · ativa</p>
        </div>
        <span className="text-[10px] text-brand-primary font-bold">✓</span>
      </div>
    </div>
  )
}

function PricingVisual() {
  return (
    <div className="text-center max-w-xs">
      <p className="font-syne text-[11px] text-brand-primary uppercase tracking-[0.18em] mb-3">
        Apex CFO · sugestão
      </p>
      <p className="font-syne font-extrabold text-[64px] text-brand-primary leading-none">
        R$ 220
      </p>
      <p className="text-xs text-text-muted mt-2">por paciente · mensal</p>
      <div className="mt-6 rounded-card bg-[var(--material-control)] p-4 space-y-1.5 text-left">
        <div className="flex justify-between text-[12px] text-text-muted">
          <span>Mediana SP · 5–10 anos</span>
          <span className="font-mono text-text-primary">R$ 180–260</span>
        </div>
        <div className="flex justify-between text-[12px] text-text-muted">
          <span>Especialidade premium</span>
          <span className="font-mono text-brand-primary">+R$ 30</span>
        </div>
        <div className="flex justify-between text-[12px] text-text-muted">
          <span>Marketplace fee 15%</span>
          <span className="font-mono text-text-primary">−R$ 33</span>
        </div>
      </div>
    </div>
  )
}

const LEADS = [
  { initials: 'LP', name: 'Lucas P., 28', tag: 'Hipertrofia · cutting', score: 94 },
  { initials: 'BN', name: 'Beatriz N., 31', tag: 'Atleta · maratona', score: 88 },
  { initials: 'FT', name: 'Felipe T., 35', tag: 'Diabetes tipo 2', score: 82 },
]

function LeadsVisual() {
  return (
    <div className="max-w-xs w-full">
      <p className="font-syne text-[11px] text-brand-primary uppercase tracking-[0.18em] mb-4 text-center">
        3 leads · últimos 30s
      </p>
      <div className="space-y-2.5">
        {LEADS.map((lead) => (
          <div
            key={lead.initials}
            className="rounded-card border border-[var(--color-border)] bg-[var(--material-control)] p-3 flex items-center gap-2.5"
          >
            <span
              className="w-9 h-9 rounded-full grid place-items-center font-syne font-extrabold text-on-primary text-xs"
              style={{
                background: 'linear-gradient(135deg, var(--color-primary), rgb(var(--color-primary-rgb) / 0.6))',
              }}
            >
              {lead.initials}
            </span>
            <div className="flex-1 min-w-0 text-left">
              <p className="text-[13px] font-medium text-text-primary">{lead.name}</p>
              <p className="text-[10.5px] text-text-muted">{lead.tag}</p>
            </div>
            <span className="font-syne font-bold text-sm text-brand-primary">{lead.score}%</span>
          </div>
        ))}
      </div>
    </div>
  )
}
