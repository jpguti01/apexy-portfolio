'use client'

import { useRef } from 'react'
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion'
import { Reveal } from '../primitives/reveal'

/**
 * Demo Pinned — 4 frames de "dia da Marina" sincronizados por scroll.
 * Sticky 2-col: copy esquerda + iPhone mockup direita. Ambos sao
 * controlados pelo mesmo stepProgress (0→3) derivado de useScroll.
 *
 * No mobile a sticky vira lista linear (cada frame ja com seu mini-screen
 * abaixo). Reduced-motion vai pelo mesmo caminho do mobile.
 */

interface Frame {
  eyebrow: string
  title: React.ReactNode
  body: string
  screen: React.ReactNode
}

const FRAMES: Frame[] = [
  {
    eyebrow: 'Manhã · 7h',
    title: (
      <>
        O paciente registra o café.{' '}
        <br />Você recebe o contexto.
      </>
    ),
    body: 'A foto vira macros, aderência ao plano e um sinal claro no dashboard. Você acompanha sem pedir print e sem depender de memória.',
    screen: <VisionScreen />,
  },
  {
    eyebrow: 'Tarde · 14h',
    title: (
      <>
        O Apex Twin sinaliza{' '}
        <br />queda de adesão.
      </>
    ),
    body: 'Rotina, refeições e wearables apontam que o paciente está saindo do plano. Você intervém cedo, com uma mensagem simples e humana.',
    screen: <TwinAlertScreen />,
  },
  {
    eyebrow: 'Noite · 19h',
    title: (
      <>
        O grupo treina junto.{' '}
        <br />Você acompanha sem caos.
      </>
    ),
    body: 'Treino sincronizado, presença, ranking e sinais de esforço em um painel só. Mais vínculo, menos mensagem perdida.',
    screen: <SquadScreen />,
  },
  {
    eyebrow: 'Domingo · 21h',
    title: (
      <>
        Seu conteúdo nasce{' '}
        <br />do atendimento real.
      </>
    ),
    body: 'Uma orientação sua vira vídeos curtos, legendas e posts úteis. Você só revisa, aprova e publica.',
    screen: <StudioScreen />,
  },
]

export function DemoPinnedSection() {
  const containerRef = useRef<HTMLDivElement>(null)
  const prefersReducedMotion = useReducedMotion()

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start start', 'end end'],
  })
  // 0 → 0, 0.25 → 1, 0.5 → 2, 0.75 → 3
  const stepProgress = useTransform(scrollYProgress, [0, 0.25, 0.5, 0.75, 1], [0, 1, 2, 3, 3])

  return (
    <section className="px-6 md:px-12 pt-24 md:pt-36 border-t border-[var(--color-border)]">
      <Reveal>
        <p className="font-syne text-[11px] font-bold uppercase tracking-[0.18em] text-text-muted mb-6">
          Um dia no Apexy
        </p>
      </Reveal>
      <Reveal delay={0.05}>
        <h2 className="font-syne font-extrabold text-[36px] md:text-[64px] leading-[0.98]">
          Do primeiro café ao pós-consulta,{' '}
          <br />
          <span className="text-brand-primary italic font-semibold">acompanhamento vivo.</span>
        </h2>
      </Reveal>

      {/* Mobile / reduced-motion: stack linear */}
      <div className={(prefersReducedMotion ? 'block' : 'md:hidden') + ' mt-12 space-y-6 pb-16'}>
        {FRAMES.map((frame, i) => (
          <Reveal key={i} delay={i * 0.05}>
            <article className="rounded-cardLg border border-[var(--color-border)] bg-[var(--material-card)] p-6">
              <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-brand-primary mb-3">
                {frame.eyebrow}
              </p>
              <h3 className="font-syne font-bold text-2xl leading-tight text-text-primary">
                {frame.title}
              </h3>
              <p className="mt-3 text-sm text-text-muted leading-relaxed">{frame.body}</p>
              <div className="mt-5 mx-auto w-full max-w-[260px]">
                <PhoneFrame>{frame.screen}</PhoneFrame>
              </div>
            </article>
          </Reveal>
        ))}
      </div>

      {/* Desktop: sticky scrub */}
      {!prefersReducedMotion && (
        <div ref={containerRef} className="hidden md:block mt-16 relative h-[400vh]">
          <div className="sticky top-24 grid grid-cols-2 gap-12 items-center">
            <div className="relative min-h-[420px]">
              {FRAMES.map((frame, i) => (
                <FrameCopy key={i} frame={frame} index={i} stepProgress={stepProgress} />
              ))}
            </div>

            <div className="flex justify-center">
              <PhoneFrame>
                <div className="relative w-full h-full">
                  {FRAMES.map((frame, i) => (
                    <PhoneScreen key={i} index={i} stepProgress={stepProgress}>
                      {frame.screen}
                    </PhoneScreen>
                  ))}
                </div>
              </PhoneFrame>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}

function FrameCopy({
  frame,
  index,
  stepProgress,
}: {
  frame: Frame
  index: number
  stepProgress: ReturnType<typeof useTransform<number, number>>
}) {
  const opacity = useTransform(stepProgress, (v) => {
    const dist = Math.abs(v - index)
    return dist < 0.5 ? 1 : 0
  })
  const y = useTransform(stepProgress, (v) => {
    const diff = v - index
    return diff > 0.5 ? -20 : diff < -0.5 ? 20 : 0
  })

  return (
    <motion.div
      className="absolute inset-0 flex flex-col justify-center"
      style={{ opacity, y }}
    >
      <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-brand-primary mb-4">
        {frame.eyebrow}
      </p>
      <h3 className="font-syne font-extrabold text-[34px] leading-[1.05] text-text-primary">
        {frame.title}
      </h3>
      <p className="mt-5 text-base text-text-muted leading-relaxed max-w-md">{frame.body}</p>
    </motion.div>
  )
}

function PhoneScreen({
  index,
  stepProgress,
  children,
}: {
  index: number
  stepProgress: ReturnType<typeof useTransform<number, number>>
  children: React.ReactNode
}) {
  const opacity = useTransform(stepProgress, (v) => {
    const dist = Math.abs(v - index)
    return dist < 0.5 ? 1 : 0
  })

  return (
    <motion.div className="absolute inset-0" style={{ opacity }}>
      {children}
    </motion.div>
  )
}

function PhoneFrame({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="relative w-[260px] h-[540px] rounded-[44px] p-2 shrink-0"
      style={{
        background: 'linear-gradient(150deg, #2a2a32, #0a0a0e)',
        boxShadow:
          '0 30px 60px -20px rgba(0,0,0,0.5), 0 0 0 1px rgba(255,255,255,0.04), inset 0 0 0 2px rgba(255,255,255,0.02)',
      }}
    >
      {/* Notch */}
      <div className="absolute top-2.5 left-1/2 -translate-x-1/2 w-24 h-5 rounded-full bg-black z-10" />
      <div className="relative w-full h-full rounded-[36px] overflow-hidden bg-black">
        {children}
      </div>
    </div>
  )
}

/* ─── Screens ──────────────────────────────────────────────────────── */

function VisionScreen() {
  return (
    <div
      className="absolute inset-0 flex flex-col p-5 pt-12"
      style={{ background: 'linear-gradient(180deg, #1a2010, #0f1109)' }}
    >
      <p className="font-mono text-[9px] text-text-muted tracking-[0.16em]">07:42 · ANALISANDO</p>
      <div className="flex-1 grid place-items-center">
        <div
          className="aspect-square w-full rounded-[20px] relative overflow-hidden"
          style={{
            background: 'linear-gradient(135deg, #5a8a2a, #2a4a18)',
            boxShadow: '0 0 60px rgb(var(--color-primary-rgb) / 0.4)',
          }}
        >
          <div
            className="absolute rounded-[14px] border-2 border-dashed"
            style={{ inset: 8, borderColor: 'var(--color-primary)' }}
          />
          <div
            className="absolute bottom-2.5 left-2.5 right-2.5 p-2 rounded-lg"
            style={{ background: 'rgba(10,12,8,0.88)' }}
          >
            <p className="font-syne font-bold text-[12px] text-brand-primary">Ovos + aveia + banana</p>
            <p className="text-[9px] text-text-muted mt-0.5">480 kcal · 32g prot · no plano</p>
          </div>
        </div>
      </div>
      <p className="font-syne text-[10px] text-text-muted text-center">
        Marina foi notificada · 0.4s
      </p>
    </div>
  )
}

function TwinAlertScreen() {
  return (
    <div
      className="absolute inset-0 flex flex-col p-5 pt-14"
      style={{ background: 'linear-gradient(180deg, #3a1a0a, #1a0a05)' }}
    >
      <p className="font-mono text-[9px] tracking-[0.16em]" style={{ color: '#ff8c5a' }}>
        APEX TWIN · ALERTA
      </p>
      <h4 className="mt-4 font-syne font-extrabold text-[26px] leading-none text-white">
        Adesão{' '}
        <br />
        em queda
      </h4>
      <div className="mt-5 h-1 rounded-full bg-white/10 overflow-hidden">
        <div className="h-full" style={{ width: '72%', background: '#ff8c5a' }} />
      </div>
      <p className="mt-2.5 text-[10px] text-white/70">3 dias sem check-in · sono baixo</p>
      <div
        className="mt-auto p-3 rounded-xl"
        style={{ background: 'rgba(255,140,90,0.12)', border: '1px solid rgba(255,140,90,0.3)' }}
      >
        <p className="text-[11px] text-white">Marina: &ldquo;Vi sua semana. Vamos ajustar?&rdquo;</p>
        <p className="text-[9px] text-white/50 mt-0.5">há 2min · enviado por voz</p>
      </div>
    </div>
  )
}

const SQUAD_PARTICIPANTS = [
  { name: 'Lucas', bpm: 142, color: '#a0a0ff' },
  { name: 'Bia', bpm: 156, color: 'var(--color-primary)' },
  { name: 'Felipe', bpm: 128, color: '#ffb84a' },
  { name: 'Carla', bpm: 149, color: '#ff7a8a' },
]

function SquadScreen() {
  return (
    <div
      className="absolute inset-0 flex flex-col p-5 pt-14"
      style={{ background: 'linear-gradient(180deg, #1a1a3a, #0a0a1a)' }}
    >
      <p className="font-mono text-[9px] tracking-[0.16em]" style={{ color: '#a0a0ff' }}>
        SQUAD · LIVE
      </p>
      <h4 className="mt-3 font-syne font-extrabold text-[22px] text-white">HIIT · 18:00</h4>
      <div className="mt-4 grid grid-cols-2 gap-2">
        {SQUAD_PARTICIPANTS.map((p) => (
          <div
            key={p.name}
            className="aspect-square rounded-xl p-2 flex flex-col justify-between"
            style={{ background: 'rgba(255,255,255,0.06)' }}
          >
            <span
              className="w-5 h-5 rounded-full"
              style={{ background: p.color }}
            />
            <div>
              <p className="text-[10px] text-white font-medium">{p.name}</p>
              <p className="text-[9px]" style={{ color: p.color }}>
                {p.bpm} bpm
              </p>
            </div>
          </div>
        ))}
      </div>
      <p className="mt-auto text-[10px] text-white/60 text-center">Marina assistindo · ao vivo</p>
    </div>
  )
}

const REELS = [
  { title: '"3 mitos da cetogênica" · 28s', g: 'linear-gradient(135deg,#3a5a1a,#1a2a08)' },
  { title: '"Receita: pão keto 5min" · 22s', g: 'linear-gradient(135deg,#5a3a1a,#2a1a08)' },
  { title: '"Quanto comer pra hipertrofia" · 35s', g: 'linear-gradient(135deg,#1a3a5a,#08182a)' },
]

function StudioScreen() {
  return (
    <div
      className="absolute inset-0 flex flex-col p-5 pt-14"
      style={{ background: 'linear-gradient(180deg, #0a1a14, #0a0c08)' }}
    >
      <p className="font-mono text-[9px] tracking-[0.16em] text-brand-primary">
        APEX STUDIO · DOM 21h
      </p>
      <h4 className="mt-3 font-syne font-extrabold text-[20px] text-white">5 reels prontos</h4>
      <div className="mt-4 flex flex-col gap-2">
        {REELS.map((reel) => (
          <div
            key={reel.title}
            className="aspect-video rounded-lg p-2 flex items-end"
            style={{ background: reel.g }}
          >
            <p className="text-[9.5px] text-white font-medium">{reel.title}</p>
          </div>
        ))}
      </div>
      <button
        type="button"
        className="mt-auto p-2.5 rounded-lg font-syne font-bold text-[10.5px] text-on-primary text-center"
        style={{ background: 'var(--color-primary)' }}
      >
        Aprovar todos →
      </button>
    </div>
  )
}
