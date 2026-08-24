import { Dna, Dumbbell, Salad, Target } from 'lucide-react'
import type { DayType, DayTargets } from '@/components/patient/day-type-switcher'

interface Props {
  name: string
  goal: string | null
  planTitle?: string | null
  birthDate: string | null
  weightKg: number | null
  bodyFatPct: number | null
  muscleMassKg: number | null
  dayTargets: Record<DayType, DayTargets> | null
}

function calcAge(birthDate: string): number {
  const birth = new Date(birthDate)
  const today = new Date()
  let age = today.getFullYear() - birth.getFullYear()
  const m = today.getMonth() - birth.getMonth()
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--
  return age
}

export function PlanHero({
  name, goal, planTitle, birthDate, weightKg, bodyFatPct, muscleMassKg, dayTargets,
}: Props) {
  const age = birthDate ? calcAge(birthDate) : null
  const target = dayTargets?.normal ?? dayTargets?.treino ?? null

  const firstName = name.split(' ')[0] || 'Paciente'
  const phaseTitle = getPhaseTitle({ goal, planTitle })

  return (
    <section className="space-y-4">
      <div>
        <p className="font-syne text-[11px] font-semibold tracking-[0.14em] uppercase text-brand-primary mb-2">
          <span className="inline-block w-1.5 h-1.5 rounded-full bg-brand-primary animate-pulse mr-2" />
          Plano ativo · Dieta + Treino
        </p>
        <h1 className="heading-display text-4xl sm:text-5xl">
          {phaseTitle.prefix} <span className="text-brand-primary">{phaseTitle.highlight}</span>
        </h1>
        <p className="text-[15px] text-text-muted mt-3 leading-relaxed max-w-xl">
          <strong className="text-text-primary">{firstName}</strong>
          {weightKg ? <> · <strong className="text-text-primary">{weightKg} kg</strong></> : null}
          {age ? <> · {age} anos</> : null}
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <Chip tone="green"><Target size={12} /> {phaseTitle.goalChip}</Chip>
        <Chip tone="neutral"><Salad size={12} /> Dieta + Treino integrados</Chip>
        {bodyFatPct != null && <Chip tone="teal"><Dna size={12} /> {bodyFatPct.toFixed(1)}% gordura</Chip>}
        {muscleMassKg != null && <Chip tone="orange"><Dumbbell size={12} /> {muscleMassKg.toFixed(1)} kg massa</Chip>}
      </div>

      {target && (
        <div className="grid grid-cols-3 gap-3">
          <MacroCard label="Proteína" value={`${target.protein_g}g`} tone="accent" />
          <MacroCard label="Carboidratos" value={`${target.carbs_g}g`} tone="orange" />
          <MacroCard label="Gorduras" value={`${target.fat_g}g`} tone="teal" />
        </div>
      )}
    </section>
  )
}

function normalizeGoalText(value: string | null | undefined): string {
  return (value ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

function getPhaseTitle({
  goal,
  planTitle,
}: {
  goal: string | null
  planTitle?: string | null
}): { prefix: string; highlight: string; goalChip: string } {
  const plan = normalizeGoalText(planTitle)
  const normalizedGoal = normalizeGoalText(goal)
  const current = plan || normalizedGoal
  const combined = `${plan} ${normalizedGoal}`

  if (
    current.includes('cut') ||
    current.includes('defin') ||
    current.includes('emagrec') ||
    current.includes('perder') ||
    current.includes('secar') ||
    combined.includes('transicionar para cut')
  ) {
    return {
      prefix: 'Fase 1:',
      highlight: 'Cutting',
      goalChip: 'Secar mantendo carga nos exercícios',
    }
  }

  if (current.includes('performance') || current.includes('forca')) {
    return {
      prefix: 'Plano de',
      highlight: 'Performance',
      goalChip: 'Manter carga e consistência',
    }
  }

  if (current.includes('bulk') || current.includes('hipertrof') || current.includes('massa')) {
    return {
      prefix: 'Fase 1:',
      highlight: 'Hipertrofia',
      goalChip: goal || 'Ganho de massa com controle',
    }
  }

  return {
    prefix: 'Plano de',
    highlight: 'Ação',
    goalChip: goal || 'Executar dieta e treino da semana',
  }
}

type Tone = 'green' | 'teal' | 'orange' | 'red' | 'neutral'

function Chip({ tone, children }: { tone: Tone; children: React.ReactNode }) {
  const toneCls: Record<Tone, string> = {
    green:   'border-brand-primary/30 text-brand-primary bg-brand-primary/10',
    teal:    'border-brand-teal/30 text-brand-teal bg-brand-teal/10',
    orange:  'border-brand-orange/30 text-brand-orange bg-brand-orange/10',
    red:     'border-brand-red/30 text-brand-red bg-brand-red/10',
    neutral: 'border-border-strong text-text-muted bg-app-bg3',
  }
  return (
    <span className={`inline-flex items-center gap-1.5 font-syne text-[11px] font-semibold tracking-[0.06em] px-3 py-1 rounded-badge border ${toneCls[tone]}`}>
      {children}
    </span>
  )
}

function MacroCard({ label, value, tone }: { label: string; value: string; tone: 'accent' | 'orange' | 'teal' }) {
  const colorCls: Record<typeof tone, string> = {
    accent: 'text-brand-primary',
    orange: 'text-brand-orange',
    teal:   'text-brand-teal',
  }
  return (
    <div className="bg-app-bg3 border border-border-strong rounded-card p-4 transition-colors hover:border-white/20">
      <p className="font-syne text-[10px] font-semibold tracking-[0.1em] uppercase text-text-muted">{label}</p>
      <p className={`font-syne text-3xl font-extrabold leading-tight mt-1 numeric ${colorCls[tone]}`}>{value}</p>
    </div>
  )
}
