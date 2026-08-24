'use client'

import { useEffect, useState, useTransition } from 'react'
import { motion } from 'framer-motion'
import { useRouter } from 'next/navigation'
import {
  CheckCircle2,
  CircleGauge,
  ClipboardCheck,
  Droplets,
  Dumbbell,
  Gamepad2,
  Loader2,
  Utensils,
} from 'lucide-react'
import type { SpecimenContext } from '@/lib/cockpit/specimen-mapping'

interface Props {
  context: SpecimenContext
}

type SpecimenView = 'pulse' | 'radar'

interface AxisItem {
  key: 'training' | 'meal' | 'water' | 'checkin'
  label: string
  value: number
  color: string
  bg: string
  actionLabel: string
  icon: typeof Dumbbell
}

const CENTER = 82
const RADAR_RADIUS = 58

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0))
}

function pointFor(index: number, total: number, value: number, radius = RADAR_RADIUS) {
  const angle = (-90 + (360 / total) * index) * (Math.PI / 180)
  const distance = clamp01(value) * radius
  return {
    x: CENTER + Math.cos(angle) * distance,
    y: CENTER + Math.sin(angle) * distance,
  }
}

function polygonPoints(values: number[]) {
  return values
    .map((value, index) => {
      const p = pointFor(index, values.length, value)
      return `${p.x},${p.y}`
    })
    .join(' ')
}

function todayLocalISO(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function TodaySpecimen({ context }: Props) {
  const [view, setView] = useState<SpecimenView>('pulse')

  useEffect(() => {
    const saved = window.localStorage.getItem('apexy:today-visualization')
    if (saved === 'pulse' || saved === 'radar') setView(saved)
  }, [])

  function selectView(next: SpecimenView) {
    setView(next)
    window.localStorage.setItem('apexy:today-visualization', next)
  }

  return (
    <div className="relative h-[460px] w-[360px] max-w-full">
      <div
        className="absolute right-2 top-2 z-30 inline-flex rounded-full border border-white/10 bg-black/55 p-1 shadow-lg backdrop-blur-xl"
        role="group"
        aria-label="Visualização do progresso diário"
      >
        <button
          type="button"
          onClick={() => selectView('pulse')}
          aria-pressed={view === 'pulse'}
          aria-label="Visualização Pulso"
          title="Pulso"
          className={`grid h-8 w-8 place-items-center rounded-full transition ${
            view === 'pulse'
              ? 'bg-brand-primary text-on-primary'
              : 'text-text-muted hover:text-text-primary'
          }`}
        >
          <CircleGauge size={15} aria-hidden />
        </button>
        <button
          type="button"
          onClick={() => selectView('radar')}
          aria-pressed={view === 'radar'}
          aria-label="Visualização Radar"
          title="Radar interativo"
          className={`grid h-8 w-8 place-items-center rounded-full transition ${
            view === 'radar'
              ? 'bg-brand-primary text-on-primary'
              : 'text-text-muted hover:text-text-primary'
          }`}
        >
          <Gamepad2 size={15} aria-hidden />
        </button>
      </div>

      {view === 'pulse' ? (
        <PulseCapsule context={context} />
      ) : (
        <BalanceRadar context={context} />
      )}
    </div>
  )
}

function BalanceRadar({ context }: Props) {
  const router = useRouter()
  const [waterMl, setWaterMl] = useState(context.centerInputs.waterMl)
  const [waterBusy, setWaterBusy] = useState(false)
  const [, startTransition] = useTransition()

  useEffect(() => {
    setWaterMl(context.centerInputs.waterMl)
  }, [context.centerInputs.waterMl])

  const waterGoalMl = context.centerInputs.waterGoalMl
  const rawAxes: AxisItem[] = [
    {
      key: 'training',
      label: 'Treino',
      value: context.sectors.training,
      color: 'rgb(212 245 106)',
      bg: 'rgba(212, 245, 106, 0.16)',
      actionLabel: context.centerInputs.trainedToday ? 'Concluído hoje' : 'Abrir treino',
      icon: Dumbbell,
    },
    {
      key: 'meal',
      label: 'Dieta',
      value: context.sectors.meal,
      color: 'rgb(168 85 247)',
      bg: 'rgba(168, 85, 247, 0.16)',
      actionLabel: 'Registrar refeição',
      icon: Utensils,
    },
    {
      key: 'water',
      label: 'Água',
      value: waterGoalMl > 0 ? waterMl / waterGoalMl : context.sectors.water,
      color: 'rgb(34 211 238)',
      bg: 'rgba(34, 211, 238, 0.16)',
      actionLabel: '+250ml',
      icon: Droplets,
    },
    {
      key: 'checkin',
      label: 'Check-in',
      value: context.sectors.checkin,
      color: 'rgb(251 191 36)',
      bg: 'rgba(251, 191, 36, 0.16)',
      actionLabel: 'Fazer check-in',
      icon: ClipboardCheck,
    },
  ]

  const axes = rawAxes.map((axis) => ({ ...axis, value: clamp01(axis.value) }))
  const pct = Math.round((axes.reduce((sum, axis) => sum + axis.value, 0) / axes.length) * 100)
  const completed = axes.filter((axis) => axis.value >= 0.995).length
  const complete = completed === axes.length
  const plannedMinutes = context.centerInputs.plannedTrainingMinutes
  const trainingStatusLabel = context.centerInputs.trainedToday
    ? 'Treino concluído'
    : plannedMinutes > 0
      ? `${plannedMinutes} min planejados`
      : null

  async function addWater() {
    if (waterBusy) return
    const nextMl = Math.min(10000, waterMl + 250)
    setWaterBusy(true)

    try {
      const res = await fetch('/api/checkin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ date: todayLocalISO(), water_ml: nextMl }),
      })
      if (!res.ok) throw new Error('water_update_failed')

      setWaterMl(nextMl)
      startTransition(() => router.refresh())
    } finally {
      setWaterBusy(false)
    }
  }

  function handleAxisAction(key: AxisItem['key']) {
    if (key === 'training') router.push('/treino')
    if (key === 'meal') router.push('/nutricao/foto')
    if (key === 'checkin') router.push('/hoje#checkin')
    if (key === 'water') void addWater()
  }

  return (
    <motion.section
      aria-label="Radar de equilíbrio diário"
      initial={{ opacity: 0, scale: 0.96, y: 10 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 170, damping: 18 }}
      className="relative flex h-[460px] w-[360px] max-w-full flex-col overflow-hidden rounded-[32px] border border-brand-primary/20 bg-[linear-gradient(145deg,rgba(255,255,255,0.07),rgba(255,255,255,0.018))] p-3 shadow-[0_30px_90px_-55px_rgba(212,245,106,0.95)]"
    >
      <div
        aria-hidden="true"
        className="absolute -left-12 top-6 h-44 w-44 rounded-full bg-brand-primary/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="absolute -right-14 bottom-8 h-48 w-48 rounded-full bg-purple-500/12 blur-3xl"
      />
      {complete && (
        <motion.span
          aria-hidden="true"
          className="absolute inset-4 rounded-[28px] border border-brand-primary/40"
          animate={{ scale: [1, 1.045, 1.08], opacity: [0.75, 0.3, 0] }}
          transition={{ duration: 1.2, repeat: 2, ease: 'easeOut' }}
        />
      )}

      <header className="relative z-10 flex items-start justify-between gap-3 pr-20">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.18em] text-brand-primary">
            Progresso diário
          </p>
          <h2 className="mt-0.5 font-syne text-lg font-extrabold leading-tight text-text-primary">
            Radar de Equilíbrio
          </h2>
        </div>
        <span className="rounded-full border border-white/10 bg-white/[0.06] px-2.5 py-1 text-[11px] font-bold text-text-muted">
          {completed}/4
        </span>
      </header>

      <div className="relative z-10 mt-2 flex items-center justify-center">
        <DailyProgressRing pct={pct} completed={completed} complete={complete} />
      </div>

      <div className="relative z-10 mt-2 rounded-[22px] border border-white/10 bg-black/20 p-2">
        <div className="mb-1.5 flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-text-muted">
            Vetor do dia
          </span>
          {trainingStatusLabel && (
            <span className="text-[10px] font-semibold text-text-faint">
              {trainingStatusLabel}
            </span>
          )}
        </div>
        <EquilibriumRadar axes={axes} complete={complete} onAxisAction={handleAxisAction} />
      </div>

      <div className="relative z-10 mt-1.5 grid grid-cols-2 gap-1.5">
        {axes.map((axis) => {
          const Icon = axis.icon
          const isWater = axis.key === 'water'
          return (
            <button
              key={axis.key}
              type="button"
              onClick={() => handleAxisAction(axis.key)}
              disabled={isWater && waterBusy}
              className="group flex min-h-9 items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.035] px-2 py-1 text-left transition hover:border-brand-primary/35 hover:bg-white/[0.065] disabled:opacity-70"
            >
              <span
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full"
                style={{ backgroundColor: axis.bg, color: axis.color }}
              >
                {isWater && waterBusy ? <Loader2 size={12} className="animate-spin" /> : <Icon size={12} />}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-[10px] font-bold text-text-primary">{axis.label}</span>
                <span className="block truncate text-[9px] text-text-muted">
                  {Math.round(axis.value * 100)}% · {axis.actionLabel}
                </span>
              </span>
            </button>
          )
        })}
      </div>
    </motion.section>
  )
}

function PulseCapsule({ context }: Props) {
  const weight = context.centerInputs.weightKg
  const adherence = Math.max(0, Math.min(100, Math.round(context.adherencePct)))
  const completed = [
    context.sectors.training,
    context.sectors.meal,
    context.sectors.water,
    context.sectors.checkin,
  ].filter((value) => value >= 0.995).length

  return (
    <motion.section
      aria-label="Pulso diário"
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ type: 'spring', stiffness: 160, damping: 18 }}
      className="relative flex h-[460px] w-[360px] max-w-full items-center justify-center overflow-hidden"
    >
      <div
        aria-hidden
        className="absolute inset-0 opacity-50 [background-image:radial-gradient(circle,rgba(212,245,106,0.32)_1px,transparent_1px)] [background-size:42px_42px]"
      />
      <motion.div
        aria-hidden
        className="absolute h-[390px] w-[230px] rounded-[120px] bg-brand-primary/10 blur-3xl"
        animate={{ opacity: [0.18, 0.42, 0.18], scale: [0.96, 1.04, 0.96] }}
        transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
      />

      <div className="relative h-[400px] w-[240px] overflow-hidden rounded-[120px] border border-brand-primary/20 bg-[linear-gradient(145deg,rgba(255,255,255,0.16),rgba(255,255,255,0.025)_42%,rgba(212,245,106,0.10))] shadow-[inset_0_0_38px_rgba(255,255,255,0.06),0_36px_100px_-50px_rgba(212,245,106,0.9)]">
        <motion.div
          aria-hidden
          className="absolute inset-x-4 bottom-4 rounded-[100px] bg-[linear-gradient(180deg,rgba(212,245,106,0.08),rgba(212,245,106,0.34))]"
          initial={{ height: 0 }}
          animate={{ height: `${Math.max(16, adherence * 0.88)}%` }}
          transition={{ type: 'spring', stiffness: 75, damping: 18 }}
        />
        <div
          aria-hidden
          className="absolute inset-5 rounded-[100px] border border-white/[0.07]"
        />
        <motion.div
          aria-hidden
          className="absolute left-1/2 top-[82px] h-px w-28 -translate-x-1/2 bg-brand-primary"
          animate={{ opacity: [0.35, 1, 0.35], scaleX: [0.74, 1, 0.74] }}
          transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
        />

        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="font-syne text-[76px] font-black leading-none text-text-primary tabular-nums">
            {weight != null ? Number(weight).toFixed(1) : adherence}
          </span>
          <span className="mt-3 text-[10px] font-black uppercase text-text-muted">
            {weight != null ? 'Peso hoje' : 'Adesão hoje'}
          </span>
          <span className="mt-5 rounded-full border border-white/10 bg-black/25 px-3 py-1 text-[10px] font-bold text-text-muted">
            {completed}/4 pilares · {adherence}%
          </span>
        </div>
      </div>
    </motion.section>
  )
}

function DailyProgressRing({
  pct,
  completed,
  complete,
}: {
  pct: number
  completed: number
  complete: boolean
}) {
  const radius = 68
  const strokeWidth = 10
  const circumference = 2 * Math.PI * radius
  const offset = circumference - (pct / 100) * circumference

  return (
    <div className="relative h-[142px] w-[142px]">
      <svg viewBox="0 0 180 180" className="h-full w-full -rotate-90">
        <defs>
          <linearGradient id="dailyProgressGradient" x1="20" y1="0" x2="160" y2="180">
            <stop offset="0%" stopColor="rgb(212 245 106)" />
            <stop offset="55%" stopColor="rgb(34 211 238)" />
            <stop offset="100%" stopColor="rgb(168 85 247)" />
          </linearGradient>
          <filter id="dailyProgressGlow">
            <feGaussianBlur stdDeviation="3.5" result="coloredBlur" />
            <feMerge>
              <feMergeNode in="coloredBlur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <circle
          cx="90"
          cy="90"
          r={radius}
          fill="transparent"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth={strokeWidth}
        />
        <motion.circle
          cx="90"
          cy="90"
          r={radius}
          fill="transparent"
          stroke="url(#dailyProgressGradient)"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ type: 'spring', stiffness: 90, damping: 16, mass: 0.9 }}
          filter="url(#dailyProgressGlow)"
        />
      </svg>
      {complete && (
        <motion.span
          aria-hidden="true"
          className="absolute inset-3 rounded-full border border-brand-primary/35"
          animate={{ scale: [1, 1.22], opacity: [0.55, 0] }}
          transition={{ duration: 1.1, repeat: 2, ease: 'easeOut' }}
        />
      )}
      <div className="absolute inset-[18px] flex flex-col items-center justify-center rounded-full bg-black/15 text-center shadow-[inset_0_0_24px_rgba(0,0,0,0.28)]">
        <span className="font-syne text-[32px] font-black leading-[0.9] text-text-primary tabular-nums">
          {pct}
        </span>
        <span className="mt-1 text-[8px] font-black uppercase tracking-[0.14em] text-text-muted">
          % do dia
        </span>
        <span className="mt-1 inline-flex max-w-[86px] items-center justify-center gap-1 rounded-full border border-white/10 bg-white/[0.06] px-1.5 py-0.5 text-[8px] font-bold leading-none text-text-muted">
          <CheckCircle2 size={9} className={complete ? 'shrink-0 text-brand-primary' : 'shrink-0 text-text-faint'} />
          {completed} pilares
        </span>
      </div>
    </div>
  )
}

function EquilibriumRadar({
  axes,
  complete,
  onAxisAction,
}: {
  axes: AxisItem[]
  complete: boolean
  onAxisAction: (key: AxisItem['key']) => void
}) {
  const values = axes.map((axis) => axis.value)
  const points = polygonPoints(values)

  return (
    <div className="relative mx-auto h-[112px] w-[170px] overflow-hidden rounded-2xl">
      <motion.div
        aria-hidden="true"
        className="absolute left-1/2 top-1/2 z-[1] h-px w-[72px] origin-left bg-gradient-to-r from-brand-primary/70 to-transparent"
        animate={{ rotate: 360 }}
        transition={{ duration: 7, repeat: Infinity, ease: 'linear' }}
      />
      <svg viewBox="0 0 164 164" className="relative z-10 h-full w-full">
        <defs>
          <filter id="radarLineGlow">
            <feGaussianBlur stdDeviation="2.2" result="coloredBlur" />
            <feMerge>
              <feMergeNode in="coloredBlur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {[0.25, 0.5, 0.75, 1].map((level) => (
          <polygon
            key={level}
            points={polygonPoints(axes.map(() => level))}
            fill="transparent"
            stroke="rgba(255,255,255,0.085)"
            strokeWidth="1"
          />
        ))}

        {axes.map((axis, index) => {
          const end = pointFor(index, axes.length, 1)
          return (
            <g key={axis.key}>
              <line
                x1={CENTER}
                y1={CENTER}
                x2={end.x}
                y2={end.y}
                stroke="rgba(255,255,255,0.12)"
                strokeWidth="1"
              />
              <text
                x={CENTER + (end.x - CENTER) * 1.22}
                y={CENTER + (end.y - CENTER) * 1.22 + 3}
                textAnchor="middle"
                className="fill-text-muted text-[8px] font-bold uppercase tracking-wide"
              >
                {axis.label}
              </text>
            </g>
          )
        })}

        <motion.polygon
          points={points}
          fill="rgba(212,245,106,0.20)"
          stroke="rgb(212 245 106)"
          strokeWidth="2"
          filter="url(#radarLineGlow)"
          initial={{ opacity: 0, scale: 0.68 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: 'spring', stiffness: 145, damping: 14 }}
          style={{ transformOrigin: `${CENTER}px ${CENTER}px` }}
        />

        {axes.map((axis, index) => {
          const p = pointFor(index, axes.length, axis.value)
          return (
            <motion.circle
              key={axis.key}
              r={axis.value >= 0.995 ? 4.5 : 3.4}
              fill={axis.color}
              role="button"
              tabIndex={0}
              aria-label={`${axis.label}: ${Math.round(axis.value * 100)}%. ${axis.actionLabel}`}
              onClick={() => onAxisAction(axis.key)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') onAxisAction(axis.key)
              }}
              initial={{ cx: CENTER, cy: CENTER, opacity: 0.2 }}
              animate={{ cx: p.x, cy: p.y, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 180, damping: 12, delay: index * 0.06 }}
              style={{ cursor: 'pointer' }}
            />
          )
        })}

        {complete && (
          <motion.circle
            cx={CENTER}
            cy={CENTER}
            r={RADAR_RADIUS + 4}
            fill="transparent"
            stroke="rgba(212,245,106,0.45)"
            strokeWidth="2"
            animate={{ r: [RADAR_RADIUS + 4, RADAR_RADIUS + 18], opacity: [0.65, 0] }}
            transition={{ duration: 1, repeat: 2, ease: 'easeOut' }}
          />
        )}
      </svg>
    </div>
  )
}
