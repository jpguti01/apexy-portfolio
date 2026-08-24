'use client'

import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Brain,
  Check,
  ChevronRight,
  Copy,
  FileDown,
  MessageCircle,
  Moon,
  Settings2,
  ShieldCheck,
  Sparkles,
  Sun,
  Utensils,
  X,
  Zap,
} from 'lucide-react'
import { twMerge } from 'tailwind-merge'
import { Avatar2, Card2, Pill2, Segmented2, WaveChart } from '@/components/ui-2.0'

export interface PulsePatient {
  id: string
  name: string
  avatarUrl?: string | null
  phone?: string | null
}

type Filter = 'todos' | 'risco' | 'treinando' | 'dormindo'
type ActivityKind = 'training' | 'sleeping' | 'awake'
type Status = 'ok' | 'atencao' | 'risco'

interface AlertRules {
  hrvDropPct: number
  minSleepHours: number
  athleteSleepHours: number
  stressLimit: number
}

interface BiometricDay {
  label: string
  hrv: number
  sono: number
  stress: number
  fc: number
}

interface BiometricSnapshot {
  activity: ActivityKind
  status: Status
  hrv: number
  hrvBaseline: number
  hrvDropPct: number
  fc: number
  sono: number
  stress: number
  recoveryScore: number
  wave: number[]
  history: BiometricDay[]
  flags: string[]
  primaryAction: string
  apexInsight: string
  quickMessage: string
}

type PulseCard = PulsePatient & { snapshot: BiometricSnapshot }

const RULES_KEY = 'apexy:pulse-alert-rules:v1'

const DEFAULT_ALERT_RULES: AlertRules = {
  hrvDropPct: 20,
  minSleepHours: 6,
  athleteSleepHours: 6.5,
  stressLimit: 55,
}

function hash(str: string): number {
  let h = 2166136261
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

function rng(seed: number) {
  let s = seed
  return () => {
    s = Math.imul(s ^ (s >>> 15), 2246822507)
    s = Math.imul(s ^ (s >>> 13), 3266489909)
    s ^= s >>> 16
    return (s >>> 0) / 0xffffffff
  }
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value))
}

function patientFirstName(name: string) {
  return name.trim().split(/\s+/)[0] || 'Paciente'
}

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

function baseSnapshotFor(patientId: string): Omit<BiometricSnapshot, 'status' | 'flags' | 'primaryAction' | 'apexInsight' | 'quickMessage'> {
  const r = rng(hash(patientId))
  const activitySeed = r()
  const activity: ActivityKind = activitySeed < 0.34 ? 'training' : activitySeed < 0.67 ? 'sleeping' : 'awake'
  const hrvBaseline = 58 + Math.floor(r() * 22)
  const recoveryBias = r()
  const hrvDropPct = Math.round(recoveryBias * 34)
  const hrv = clamp(Math.round(hrvBaseline * (1 - hrvDropPct / 100)), 34, 86)
  const sono = Number((5.4 + r() * 3.2).toFixed(1))
  const stress = Math.floor(r() * 72)
  const fc = activity === 'training'
    ? 126 + Math.floor(r() * 34)
    : 56 + Math.floor(r() * 22)

  const history = Array.from({ length: 7 }, (_, i) => {
    const dayNoise = (r() - 0.5) * 14
    return {
      label: ['D-6', 'D-5', 'D-4', 'D-3', 'D-2', 'Ontem', 'Hoje'][i],
      hrv: clamp(Math.round((i === 6 ? hrv : hrvBaseline + dayNoise) - (i > 3 ? hrvDropPct * 0.18 : 0)), 32, 92),
      sono: Number(clamp((i === 6 ? sono : 6.1 + r() * 2.3 - (i > 4 ? hrvDropPct * 0.015 : 0)), 4.6, 9.3).toFixed(1)),
      stress: clamp(Math.round((i === 6 ? stress : 18 + r() * 42 + (i > 4 ? hrvDropPct * 0.22 : 0))), 0, 85),
      fc: clamp(Math.round((i === 6 ? fc : 58 + r() * 20 + (activity === 'training' && i === 6 ? 62 : 0))), 50, 165),
    }
  })

  const wave = Array.from({ length: 36 }, (_, i) => {
    const day = history[Math.min(history.length - 1, Math.floor(i / 6))]
    return 50 + (day.hrv - 45) * 0.7 + Math.sin(i * 0.9) * 8 + (r() - 0.5) * 12
  })

  const recoveryScore = clamp(Math.round((hrv / hrvBaseline) * 42 + (sono / 8) * 34 + (1 - stress / 100) * 24), 0, 100)

  return {
    activity,
    hrv,
    hrvBaseline,
    hrvDropPct,
    fc,
    sono,
    stress,
    recoveryScore,
    wave,
    history,
  }
}

function evaluateSnapshot(base: ReturnType<typeof baseSnapshotFor>, patient: PulsePatient, rules: AlertRules): BiometricSnapshot {
  const flags: string[] = []
  const sleepTarget = base.activity === 'training' ? rules.athleteSleepHours : rules.minSleepHours

  if (base.hrvDropPct >= rules.hrvDropPct) flags.push(`HRV ${base.hrvDropPct}% abaixo da base`)
  if (base.sono < sleepTarget) flags.push(`Sono abaixo de ${sleepTarget.toFixed(1)}h`)
  if (base.stress >= rules.stressLimit) flags.push(`Stress em ${base.stress}`)
  if (base.activity !== 'training' && base.fc >= 78) flags.push('FC de repouso acima do esperado')

  const isRisk =
    base.hrvDropPct >= rules.hrvDropPct + 10 ||
    base.sono <= sleepTarget - 0.7 ||
    base.stress >= rules.stressLimit + 12
  const status: Status = isRisk ? 'risco' : flags.length > 0 ? 'atencao' : 'ok'

  const first = patientFirstName(patient.name)
  const primaryAction =
    status === 'ok'
      ? 'Manter plano e reforcar aderencia.'
      : base.sono < sleepTarget
        ? 'Enviar ajuste de rotina noturna e revisar ceia.'
        : base.hrvDropPct >= rules.hrvDropPct
          ? 'Revisar carga do treino e carboidrato pre-treino.'
          : 'Checar stress, cafeina e janela de sono.'

  const apexInsight =
    status === 'ok'
      ? `${first} esta dentro dos alvos de recuperacao. Bom momento para reforcar execucao e consistencia.`
      : `${first} mostrou recuperacao abaixo do esperado: ${flags.slice(0, 2).join(' + ')}. Sugestao: confirmar sintomas, checar treino recente e ajustar a conduta alimentar com revisao humana.`

  const quickMessage =
    status === 'ok'
      ? `Oi, ${first}. Seus dados de hoje estao estaveis. Vamos manter o plano e caprichar na consistencia.`
      : `Oi, ${first}. Vi uma queda nos seus dados de recuperacao hoje. Me responde como foi seu sono, treino e energia? Vou revisar se precisamos ajustar algo no plano.`

  return {
    ...base,
    status,
    flags,
    primaryAction,
    apexInsight,
    quickMessage,
  }
}

const ACTIVITY_LABEL: Record<ActivityKind, { label: string; icon: typeof Sun }> = {
  training: { label: 'treinando · 23min', icon: Zap },
  sleeping: { label: 'dormindo', icon: Moon },
  awake: { label: 'acordado · descansado', icon: Sun },
}

const STATUS_PILL: Record<Status, { tone: 'success' | 'warning' | 'danger'; label: string; color: string }> = {
  ok: { tone: 'success', label: 'OK', color: 'var(--color-primary)' },
  atencao: { tone: 'warning', label: 'ATEN.', color: 'var(--brand-orange)' },
  risco: { tone: 'danger', label: 'RISCO', color: 'var(--brand-red)' },
}

export function PulseGrid({ patients }: { patients: PulsePatient[] }) {
  const [filter, setFilter] = useState<Filter>('todos')
  const [rules, setRules] = useState<AlertRules>(DEFAULT_ALERT_RULES)
  const [rulesReady, setRulesReady] = useState(false)
  const [showRules, setShowRules] = useState(false)
  const [selected, setSelected] = useState<PulseCard | null>(null)

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(RULES_KEY)
      if (saved) setRules({ ...DEFAULT_ALERT_RULES, ...JSON.parse(saved) })
    } catch {
      // localStorage can be unavailable in strict browser contexts.
    } finally {
      setRulesReady(true)
    }
  }, [])

  useEffect(() => {
    if (!rulesReady) return
    window.localStorage.setItem(RULES_KEY, JSON.stringify(rules))
  }, [rules, rulesReady])

  const cards = useMemo<PulseCard[]>(() => {
    return patients.map((p) => ({
      ...p,
      snapshot: evaluateSnapshot(baseSnapshotFor(p.id), p, rules),
    }))
  }, [patients, rules])

  const visible = useMemo(() => {
    if (filter === 'todos') return cards
    if (filter === 'risco') return cards.filter((c) => c.snapshot.status !== 'ok')
    if (filter === 'treinando') return cards.filter((c) => c.snapshot.activity === 'training')
    return cards.filter((c) => c.snapshot.activity === 'sleeping')
  }, [cards, filter])

  const liveCount = cards.length
  const alertCount = cards.filter((c) => c.snapshot.status !== 'ok').length
  const avgRecovery = cards.length
    ? Math.round(cards.reduce((sum, c) => sum + c.snapshot.recoveryScore, 0) / cards.length)
    : 0

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-text-muted">
          <span className="inline-flex h-2 w-2 rounded-full bg-brand-primary animate-pulse" />
          <span className="font-mono">{liveCount} pacientes ao vivo</span>
          <span className="opacity-50">·</span>
          <span>{alertCount} alertas ativos</span>
          <span className="hidden sm:inline opacity-50">·</span>
          <span className="hidden sm:inline">Apexy Connect · Apple Health · Oura · Whoop · Garmin</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowRules((value) => !value)}
            className={twMerge(
              'inline-flex h-10 items-center gap-2 rounded-pill border px-3 text-xs font-bold transition-all',
              showRules
                ? 'border-[rgb(var(--color-primary-rgb)/0.45)] bg-[rgb(var(--color-primary-rgb)/0.12)] text-brand-primary'
                : 'border-[var(--color-border)] bg-[var(--material-control)] text-text-muted hover:border-[rgb(var(--color-primary-rgb)/0.28)] hover:text-text-primary',
            )}
          >
            <Settings2 size={14} />
            Regras
          </button>
          <Segmented2<Filter>
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'todos', label: 'Todos' },
              { value: 'risco', label: 'Em risco' },
              { value: 'treinando', label: 'Treinando' },
              { value: 'dormindo', label: 'Dormindo' },
            ]}
          />
        </div>
      </div>

      <Card2 className="relative overflow-hidden border-[rgb(var(--color-primary-rgb)/0.18)] bg-[linear-gradient(135deg,rgb(var(--color-primary-rgb)/0.10),rgba(255,255,255,0.035)_44%,rgba(0,0,0,0.12))]">
        <div className="pointer-events-none absolute -right-20 -top-24 h-56 w-56 rounded-full bg-[rgb(var(--color-primary-rgb)/0.12)] blur-3xl" />
        <div className="relative flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="max-w-3xl">
            <p className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.16em] text-brand-primary">
              <ShieldCheck size={13} />
              Acompanhamento VIP 24/7
            </p>
            <p className="mt-2 text-sm text-text-secondary md:text-base">
              Transforme consulta pontual em acompanhamento vivo: sono, HRV e stress acionam intervencoes no momento em que a fisiologia do paciente pedir.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center md:w-[340px]">
            <MiniKpi label="Recuperacao" value={`${avgRecovery}%`} />
            <MiniKpi label="Alertas" value={String(alertCount)} />
            <MiniKpi label="Conectados" value={String(liveCount)} />
          </div>
        </div>
      </Card2>

      <AnimatePresence initial={false}>
        {showRules && (
          <motion.div
            initial={{ opacity: 0, height: 0, y: -6 }}
            animate={{ opacity: 1, height: 'auto', y: 0 }}
            exit={{ opacity: 0, height: 0, y: -6 }}
            transition={{ duration: 0.22 }}
            className="overflow-hidden"
          >
            <Card2 className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              <RuleSlider
                label="Queda de HRV"
                value={rules.hrvDropPct}
                min={10}
                max={40}
                suffix="%"
                helper="Badge ATEN. quando cair abaixo da media base."
                onChange={(hrvDropPct) => setRules((prev) => ({ ...prev, hrvDropPct }))}
              />
              <RuleSlider
                label="Sono minimo"
                value={rules.minSleepHours}
                min={4}
                max={8}
                step={0.5}
                suffix="h"
                helper="Alerta para pacientes gerais."
                onChange={(minSleepHours) => setRules((prev) => ({ ...prev, minSleepHours }))}
              />
              <RuleSlider
                label="Sono atleta"
                value={rules.athleteSleepHours}
                min={5}
                max={9}
                step={0.5}
                suffix="h"
                helper="Regra aplicada em dia de treino."
                onChange={(athleteSleepHours) => setRules((prev) => ({ ...prev, athleteSleepHours }))}
              />
              <RuleSlider
                label="Stress maximo"
                value={rules.stressLimit}
                min={30}
                max={80}
                suffix=""
                helper="Acima disso, o card vira intervencao."
                onChange={(stressLimit) => setRules((prev) => ({ ...prev, stressLimit }))}
              />
            </Card2>
          </motion.div>
        )}
      </AnimatePresence>

      {visible.length === 0 ? (
        <Card2 className="text-center py-16">
          <p className="text-sm text-text-muted">
            Nenhum paciente neste filtro agora.
          </p>
        </Card2>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {visible.map((p) => (
            <PulsePatientCard
              key={p.id}
              patient={p}
              onOpen={() => setSelected(p)}
            />
          ))}
        </div>
      )}

      <PulsePatientDrawer patient={selected} onClose={() => setSelected(null)} />
    </div>
  )
}

function PulsePatientCard({ patient, onOpen }: { patient: PulseCard; onOpen: () => void }) {
  const ActivityIcon = ACTIVITY_LABEL[patient.snapshot.activity].icon
  const statusInfo = STATUS_PILL[patient.snapshot.status]

  return (
    <Card2
      role="button"
      tabIndex={0}
      hover
      onClick={onOpen}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          onOpen()
        }
      }}
      className={twMerge(
        'group relative cursor-pointer overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:scale-[1.008] active:scale-[0.99]',
        patient.snapshot.status === 'ok'
          ? 'hover:border-[rgb(var(--color-primary-rgb)/0.46)] hover:bg-[rgb(var(--color-primary-rgb)/0.045)]'
          : patient.snapshot.status === 'atencao'
            ? 'border-brand-orange/25 hover:border-brand-orange/50 hover:bg-brand-orange/5'
            : 'border-brand-red/25 hover:border-brand-red/50 hover:bg-brand-red/5',
      )}
      style={{
        boxShadow: patient.snapshot.status === 'ok'
          ? undefined
          : patient.snapshot.status === 'atencao'
            ? '0 22px 80px -62px rgba(245,135,74,0.75)'
            : '0 22px 80px -62px rgba(245,90,90,0.75)',
      }}
    >
      <div className="pointer-events-none absolute -right-20 -top-16 h-44 w-44 rounded-full opacity-0 blur-3xl transition-opacity duration-300 group-hover:opacity-100"
        style={{ background: statusInfo.color }}
      />
      <div className="relative flex items-center gap-3">
        <Avatar2 initials={initialsOf(patient.name)} src={patient.avatarUrl ?? undefined} alt={patient.name} size={40} />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-text-primary truncate">{patient.name}</p>
          <p className="text-[11px] text-text-muted inline-flex items-center gap-1">
            <ActivityIcon size={11} />
            {ACTIVITY_LABEL[patient.snapshot.activity].label}
          </p>
        </div>
        <Pill2 tone={statusInfo.tone} size="xs">
          {statusInfo.label}
        </Pill2>
      </div>

      <div className="relative mt-3">
        <WaveChart values={patient.snapshot.wave} width={300} height={54} color={statusInfo.color} className="w-full drop-shadow-[0_0_10px_currentColor]" />
      </div>

      <div className="mt-3 grid grid-cols-4 gap-2 text-[11px]">
        <Metric label="HRV" value={`${patient.snapshot.hrv}ms`} muted={patient.snapshot.hrvDropPct >= 20} />
        <Metric label="FC" value={`${patient.snapshot.fc}bpm`} />
        <Metric label="Sono" value={`${patient.snapshot.sono}h`} muted={patient.snapshot.sono < 6.5} />
        <Metric label="Stress" value={String(patient.snapshot.stress)} muted={patient.snapshot.stress >= 55} />
      </div>

      <div className="mt-3 flex items-center justify-between gap-3 border-t theme-divider pt-3">
        <p className="min-w-0 truncate text-[11px] font-medium text-text-muted">
          {patient.snapshot.primaryAction}
        </p>
        <span className="theme-icon-button grid h-7 w-7 shrink-0 place-items-center rounded-full transition-all group-hover:border-[rgb(var(--color-primary-rgb)/0.32)] group-hover:text-brand-primary">
          <ChevronRight size={14} />
        </span>
      </div>
    </Card2>
  )
}

function PulsePatientDrawer({ patient, onClose }: { patient: PulseCard | null; onClose: () => void }) {
  const [mounted, setMounted] = useState(false)
  const [analysisState, setAnalysisState] = useState<'idle' | 'loading' | 'ready'>('idle')
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    if (!patient) return
    setAnalysisState('idle')
    setCopied(false)
  }, [patient])

  useEffect(() => {
    if (!patient) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [patient, onClose])

  if (!mounted) return null

  const statusInfo = patient ? STATUS_PILL[patient.snapshot.status] : null
  const whatsappUrl = patient?.phone ? buildWhatsAppUrl(patient.phone, patient.snapshot.quickMessage) : null

  const content = (
    <AnimatePresence>
      {patient && statusInfo && (
        <>
          <motion.div
            key="pulse-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="fixed inset-0 z-[70] bg-black/45 backdrop-blur-sm"
            aria-hidden
          />
          <motion.aside
            key={patient.id}
            initial={{ x: '100%', opacity: 0.7 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: '100%', opacity: 0.7 }}
            transition={{ type: 'spring', stiffness: 300, damping: 32 }}
            className="fixed right-0 top-0 z-[71] flex h-dvh w-full max-w-[520px] flex-col overflow-hidden border-l border-[var(--color-border)] bg-[var(--color-bg2)] shadow-2xl"
            role="dialog"
            aria-modal="true"
            aria-label={`Biometria de ${patient.name}`}
          >
            <header className="relative overflow-hidden border-b theme-divider px-5 py-4">
              <div
                className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full opacity-20 blur-3xl"
                style={{ background: statusInfo.color }}
              />
              <div className="relative flex items-start gap-3">
                <Avatar2 initials={initialsOf(patient.name)} src={patient.avatarUrl ?? undefined} alt={patient.name} size={48} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="truncate font-syne text-xl font-bold text-text-primary">{patient.name}</h2>
                    <Pill2 tone={statusInfo.tone} size="xs">{statusInfo.label}</Pill2>
                  </div>
                  <p className="mt-1 text-xs text-text-muted">
                    Stream biometrico · ultimos 7 dias · Apex Connect
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="theme-icon-button grid h-9 w-9 place-items-center rounded-full transition-colors"
                  aria-label="Fechar"
                >
                  <X size={16} />
                </button>
              </div>
            </header>

            <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5">
              <div className="grid grid-cols-4 gap-2">
                <DrawerMetric label="HRV" value={`${patient.snapshot.hrv}ms`} detail={`base ${patient.snapshot.hrvBaseline}ms`} />
                <DrawerMetric label="Sono" value={`${patient.snapshot.sono}h`} detail="noite" />
                <DrawerMetric label="Stress" value={String(patient.snapshot.stress)} detail="0-100" />
                <DrawerMetric label="Score" value={`${patient.snapshot.recoveryScore}%`} detail="recuperacao" />
              </div>

              <Card2 className="space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-brand-primary">Ultimos 7 dias</p>
                    <h3 className="font-syne text-lg font-bold text-text-primary">HRV + sono</h3>
                  </div>
                  <Pill2 tone={patient.snapshot.status === 'ok' ? 'success' : patient.snapshot.status === 'atencao' ? 'warning' : 'danger'} soft size="xs">
                    {patient.snapshot.hrvDropPct}% queda HRV
                  </Pill2>
                </div>
                <RecoveryHistoryChart days={patient.snapshot.history} />
              </Card2>

              <Card2 className="space-y-3">
                <div className="flex items-center gap-2">
                  <Brain size={16} className="text-brand-primary" />
                  <h3 className="font-syne text-base font-bold text-text-primary">Leitura do alerta</h3>
                </div>
                {patient.snapshot.flags.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {patient.snapshot.flags.map((flag) => (
                      <span key={flag} className="theme-panel-muted rounded-full px-2.5 py-1 text-[11px] font-medium text-text-secondary">
                        {flag}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-text-muted">Paciente dentro das regras atuais de alerta.</p>
                )}
                <p className="text-sm leading-relaxed text-text-secondary">{patient.snapshot.apexInsight}</p>
              </Card2>

              <Card2 className="space-y-3 border-[rgb(var(--color-primary-rgb)/0.18)]">
                <div className="flex items-center gap-2">
                  <Sparkles size={16} className="text-brand-primary" />
                  <h3 className="font-syne text-base font-bold text-text-primary">Apex IA</h3>
                </div>
                {analysisState === 'idle' && (
                  <p className="text-sm text-text-muted">
                    Cruze biometria, aderencia e plano alimentar para gerar uma proxima conduta revisavel.
                  </p>
                )}
                {analysisState === 'loading' && (
                  <div className="space-y-2">
                    <div className="theme-track h-3 w-3/4 animate-pulse rounded-full" />
                    <div className="theme-track h-3 w-1/2 animate-pulse rounded-full" />
                    <p className="text-xs text-text-muted">Apex analisando variacao de HRV, sono e stress...</p>
                  </div>
                )}
                {analysisState === 'ready' && (
                  <div className="rounded-2xl border border-[rgb(var(--color-primary-rgb)/0.18)] bg-[rgb(var(--color-primary-rgb)/0.07)] p-3">
                    <p className="text-sm font-medium leading-relaxed text-text-primary">
                      {patient.snapshot.apexInsight}
                    </p>
                    <p className="mt-2 text-xs text-text-muted">
                      Conduta sugerida: {patient.snapshot.primaryAction} Sempre confirmar contexto e revisar clinicamente antes de alterar plano.
                    </p>
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setAnalysisState('loading')
                    window.setTimeout(() => setAnalysisState('ready'), 650)
                  }}
                  className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-pill bg-brand-primary px-4 text-sm font-bold text-on-primary transition-all hover:-translate-y-0.5 hover:shadow-[0_18px_42px_rgb(var(--color-primary-rgb)/0.18)] active:scale-[0.98]"
                >
                  <Sparkles size={16} />
                  {analysisState === 'ready' ? 'Reanalisar com Apex IA' : 'Analisar dados biometricos'}
                </button>
              </Card2>
            </div>

            <footer className="grid gap-2 border-t theme-divider bg-[var(--material-bar)] px-5 py-4 sm:grid-cols-4">
              {whatsappUrl ? (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-pill border border-[rgb(var(--color-primary-rgb)/0.28)] bg-[rgb(var(--color-primary-rgb)/0.10)] px-3 text-xs font-bold text-brand-primary transition-all hover:-translate-y-0.5"
                >
                  <MessageCircle size={15} />
                  WhatsApp
                </a>
              ) : (
                <button
                  type="button"
                  disabled
                  className="theme-panel-muted inline-flex h-11 items-center justify-center gap-2 rounded-pill px-3 text-xs font-bold text-text-muted opacity-60"
                >
                  <MessageCircle size={15} />
                  Sem telefone
                </button>
              )}
              <a
                href={`/pacientes/${patient.id}?tab=plano`}
                className="theme-panel-muted inline-flex h-11 items-center justify-center gap-2 rounded-pill px-3 text-xs font-bold text-text-secondary transition-all hover:-translate-y-0.5 hover:border-brand-orange/35 hover:text-brand-orange"
              >
                <Utensils size={15} />
                Ajustar plano
              </a>
              <a
                href={`/api/reports/monthly-evolution?patient_id=${patient.id}`}
                target="_blank"
                rel="noreferrer"
                className="theme-panel-muted inline-flex h-11 items-center justify-center gap-2 rounded-pill px-3 text-xs font-bold text-text-secondary transition-all hover:-translate-y-0.5 hover:border-[rgb(var(--color-primary-rgb)/0.28)] hover:text-brand-primary"
              >
                <FileDown size={15} />
                Relatorio mensal
              </a>
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard?.writeText(patient.snapshot.quickMessage)
                  setCopied(true)
                  window.setTimeout(() => setCopied(false), 1600)
                }}
                className="theme-panel-muted inline-flex h-11 items-center justify-center gap-2 rounded-pill px-3 text-xs font-bold text-text-secondary transition-all hover:-translate-y-0.5 hover:border-[rgb(var(--color-primary-rgb)/0.28)] hover:text-brand-primary"
              >
                {copied ? <Check size={15} /> : <Copy size={15} />}
                {copied ? 'Copiado' : 'Copiar texto'}
              </button>
            </footer>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  )

  return createPortal(content, document.body)
}

function RecoveryHistoryChart({ days }: { days: BiometricDay[] }) {
  const width = 420
  const height = 160
  const padX = 18
  const padY = 18
  const plotW = width - padX * 2
  const plotH = height - padY * 2
  const hrvMin = Math.min(...days.map((d) => d.hrv)) - 4
  const hrvMax = Math.max(...days.map((d) => d.hrv)) + 4
  const sleepMin = 4
  const sleepMax = 9
  const x = (i: number) => padX + (i / (days.length - 1)) * plotW
  const yHrv = (v: number) => padY + (1 - (v - hrvMin) / (hrvMax - hrvMin || 1)) * plotH
  const ySleep = (v: number) => padY + (1 - (v - sleepMin) / (sleepMax - sleepMin)) * plotH
  const pathFor = (points: Array<{ x: number; y: number }>) => points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x},${p.y}`).join(' ')
  const hrvPath = pathFor(days.map((d, i) => ({ x: x(i), y: yHrv(d.hrv) })))
  const sleepPath = pathFor(days.map((d, i) => ({ x: x(i), y: ySleep(d.sono) })))

  return (
    <div className="space-y-3">
      <svg viewBox={`0 0 ${width} ${height}`} className="h-40 w-full overflow-visible" aria-hidden>
        {[0.25, 0.5, 0.75].map((pct) => (
          <line
            key={pct}
            x1={padX}
            x2={width - padX}
            y1={padY + plotH * pct}
            y2={padY + plotH * pct}
            stroke="rgba(255,255,255,0.08)"
            strokeDasharray="4 6"
          />
        ))}
        <path d={hrvPath} fill="none" stroke="rgb(var(--color-primary-rgb))" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
        <path d={sleepPath} fill="none" stroke="rgb(168 85 247)" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
        {days.map((d, i) => (
          <g key={d.label}>
            <circle cx={x(i)} cy={yHrv(d.hrv)} r={3.5} fill="rgb(var(--color-primary-rgb))" />
            <circle cx={x(i)} cy={ySleep(d.sono)} r={3} fill="rgb(168 85 247)" />
          </g>
        ))}
      </svg>
      <div className="flex items-center justify-between gap-2 text-[10px] text-text-muted">
        {days.map((d) => <span key={d.label}>{d.label}</span>)}
      </div>
      <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium text-text-muted">
        <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-brand-primary" /> HRV</span>
        <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-purple-400" /> Sono</span>
      </div>
    </div>
  )
}

function RuleSlider({
  label,
  value,
  min,
  max,
  step = 1,
  suffix,
  helper,
  onChange,
}: {
  label: string
  value: number
  min: number
  max: number
  step?: number
  suffix: string
  helper: string
  onChange: (value: number) => void
}) {
  return (
    <label className="block">
      <span className="flex items-center justify-between gap-3">
        <span className="text-xs font-bold text-text-primary">{label}</span>
        <span className="font-mono text-xs font-bold text-brand-primary">{value}{suffix}</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="mt-3 w-full accent-[rgb(var(--color-primary-rgb))]"
      />
      <span className="mt-1 block text-[11px] leading-relaxed text-text-muted">{helper}</span>
    </label>
  )
}

function Metric({ label, value, muted = false }: { label: string; value: string; muted?: boolean }) {
  return (
    <div>
      <p className="text-text-muted text-[10px] uppercase tracking-wide">{label}</p>
      <p className={twMerge('font-mono text-xs font-medium', muted ? 'text-brand-orange' : 'text-text-primary')}>{value}</p>
    </div>
  )
}

function DrawerMetric({ label, value, detail }: { label: string; value: string; detail: string }) {
  return (
    <div className="theme-panel-muted rounded-2xl p-3">
      <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-text-muted">{label}</p>
      <p className="mt-1 font-syne text-xl font-bold text-text-primary">{value}</p>
      <p className="text-[10px] text-text-muted">{detail}</p>
    </div>
  )
}

function MiniKpi({ label, value }: { label: string; value: string }) {
  return (
    <div className="theme-panel-muted rounded-2xl px-3 py-2">
      <p className="font-syne text-lg font-bold text-text-primary">{value}</p>
      <p className="text-[10px] font-medium uppercase tracking-[0.08em] text-text-muted">{label}</p>
    </div>
  )
}

function buildWhatsAppUrl(phone: string, message: string) {
  const digits = phone.replace(/\D/g, '')
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`
}
