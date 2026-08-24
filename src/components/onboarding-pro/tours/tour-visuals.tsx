'use client'

import {
  AlertTriangle,
  Activity,
  Sparkles,
  CalendarPlus,
  FilePlus2,
  Dumbbell,
  ShieldCheck,
  Target,
  Users,
  TrendingUp,
  type LucideIcon,
} from 'lucide-react'
import { ApexClinicoIcon } from '@/components/icons/apex-clinico-icon'
import type { TourVisualKind } from './tour-content'

/**
 * Inline mock visuals shown at the top of each tour slide.
 * These are intentionally NOT real screenshots — they're abstracted UI
 * impressions that read fast and stay theme-aware.
 */
export function TourVisual({ kind }: { kind: TourVisualKind }) {
  switch (kind) {
    case 'kpis-dashboard':       return <KpisDashboard />
    case 'alerts':                return <AlertsMock />
    case 'quick-actions':         return <QuickActionsMock />
    case 'clinico-chat':          return <ClinicoChatMock />
    case 'clinico-prompts':       return <ClinicoPromptsMock />
    case 'clinico-audit':         return <ClinicoAuditMock />
    case 'clinico-context':       return <ClinicoContextMock />
    case 'cfo-revenue':           return <CfoRevenueMock />
    case 'cfo-insights':          return <CfoInsightsMock />
    case 'cfo-forecast':          return <CfoForecastMock />
    case 'marketplace-profile':   return <MarketplaceProfileMock />
    case 'marketplace-match':     return <MarketplaceMatchMock />
    case 'marketplace-funnel':    return <MarketplaceFunnelMock />
    default:                      return null
  }
}

function VisualFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-card border border-[var(--color-border)] bg-[var(--material-card)] p-5 overflow-hidden">
      {children}
    </div>
  )
}

// ── Dashboard tour ─────────────────────────────────────────────────────

function KpisDashboard() {
  const tiles = [
    { label: 'Pacientes ativos', value: '24',     rgb: 'var(--color-primary-rgb)' },
    { label: 'Consultas hoje',   value: '6',      rgb: '212 245 106' },
    { label: 'Receita do mês',   value: 'R$14.2k', rgb: '245 158 11' },
    { label: 'Planos criados',   value: '47',     rgb: '168 85 247' },
  ]
  return (
    <VisualFrame>
      <div className="grid grid-cols-2 gap-2">
        {tiles.map((t) => (
          <div key={t.label} className="bg-[var(--color-bg2)] rounded-card border border-[var(--color-hairline)] p-3">
            <span
              className="w-6 h-6 rounded-full flex items-center justify-center mb-1.5"
              style={{ background: `rgb(${t.rgb} / 0.094)`, border: `1px solid rgb(${t.rgb} / 0.188)` }}
            >
              <span className="w-1.5 h-1.5 rounded-full" style={{ background: `rgb(${t.rgb})` }} />
            </span>
            <p className="font-syne text-lg font-extrabold text-text-primary">{t.value}</p>
            <p className="text-[9px] text-text-muted mt-0.5">{t.label}</p>
          </div>
        ))}
      </div>
    </VisualFrame>
  )
}

function AlertsMock() {
  const items = [
    { name: 'Lucas P.',     hint: 'sem check-in há 6d',  icon: AlertTriangle, tone: '245 158 11' },
    { name: 'Camila R.',    hint: 'plano vence em 2d',   icon: Activity,      tone: '245 158 11' },
    { name: 'Eduardo L.',   hint: 'sem check-in há 8d',  icon: AlertTriangle, tone: '245 90 90' },
  ]
  return (
    <VisualFrame>
      <div className="flex items-center gap-2 mb-3">
        <AlertTriangle size={12} style={{ color: 'rgb(245 158 11)' }} />
        <p className="text-[10px] font-semibold uppercase tracking-widest text-text-muted">Alertas clínicos · 3 itens</p>
      </div>
      <ul className="space-y-1.5">
        {items.map((it) => {
          const Icon = it.icon
          return (
            <li key={it.name} className="flex items-center gap-2 text-xs">
              <Icon size={10} style={{ color: `rgb(${it.tone})` }} />
              <span className="text-text-primary">{it.name}</span>
              <span className="text-text-muted ml-auto text-[10px]">{it.hint}</span>
            </li>
          )
        })}
      </ul>
    </VisualFrame>
  )
}

function QuickActionsMock() {
  const actions = [
    { icon: CalendarPlus, label: 'Liberar horário',         rgb: '212 245 106' },
    { icon: FilePlus2,    label: 'Plano nutricional',       rgb: 'var(--color-primary-rgb)' },
    { icon: Dumbbell,     label: 'Plano de treino',         rgb: '168 85 247' },
    { icon: ApexClinicoIcon, label: 'Apex Clínico',         rgb: '245 158 11' },
  ]
  return (
    <VisualFrame>
      <p className="text-[10px] font-semibold uppercase tracking-widest text-text-muted mb-3">Ações rápidas</p>
      <div className="grid grid-cols-2 gap-2">
        {actions.map((a) => {
          const Icon = a.icon
          return (
            <div key={a.label} className="bg-[var(--color-bg2)] rounded-input border border-[var(--color-hairline)] p-2.5 flex items-center gap-2">
              <span
                className="w-6 h-6 rounded-input flex items-center justify-center flex-shrink-0"
                style={{ background: `rgb(${a.rgb} / 0.094)`, border: `1px solid rgb(${a.rgb} / 0.188)` }}
              >
                <Icon size={11} style={{ color: `rgb(${a.rgb})` }} />
              </span>
              <span className="text-[11px] text-text-primary leading-tight">{a.label}</span>
            </div>
          )
        })}
      </div>
    </VisualFrame>
  )
}

// ── Apex Clínico tour ──────────────────────────────────────────────────

function ClinicoChatMock() {
  return (
    <VisualFrame>
      <div className="space-y-2">
        <div className="flex justify-end">
          <div className="bg-brand-primary text-on-primary rounded-card rounded-tr-sm px-3 py-2 text-xs max-w-[80%]">
            Cole aqui o exame do Lucas — interpreta e sugere ajuste do plano.
          </div>
        </div>
        <div className="flex justify-start">
          <div className="bg-[var(--color-bg2)] border border-[var(--color-hairline)] rounded-card rounded-tl-sm px-3 py-2 text-xs max-w-[85%] text-text-primary">
            Identifiquei <span className="text-brand-primary font-semibold">B12 baixa (190 pg/mL)</span> e ferritina no limite. Sugiro adicionar suplementação B12 e revisar consumo de carne vermelha. Aprovar?
            <div className="mt-2 flex gap-1.5">
              <span className="text-[9px] uppercase rounded-full bg-brand-primary-soft-15 text-brand-primary px-2 py-0.5 font-bold">✓ Aprovar</span>
              <span className="text-[9px] uppercase rounded-full bg-[var(--material-control)] text-text-muted px-2 py-0.5 font-bold">Editar</span>
            </div>
          </div>
        </div>
      </div>
    </VisualFrame>
  )
}

function ClinicoPromptsMock() {
  const prompts = [
    { label: 'Plano nutricional cutting',   rgb: 'var(--color-primary-rgb)' },
    { label: 'Recomposição corporal',        rgb: '212 245 106' },
    { label: 'Interpretar exame',           rgb: '245 158 11' },
    { label: 'Sugerir suplementação',       rgb: '236 72 153' },
    { label: 'Estruturar anamnese',          rgb: '100 116 139' },
    { label: 'Treino A/B/C hipertrofia',    rgb: '168 85 247' },
  ]
  return (
    <VisualFrame>
      <div className="flex items-center gap-2 mb-3">
        <Sparkles size={11} className="text-brand-primary" />
        <p className="text-[10px] font-semibold uppercase tracking-widest text-text-muted">Comece com um prompt rápido</p>
      </div>
      <div className="grid grid-cols-2 gap-1.5">
        {prompts.map((p) => (
          <div
            key={p.label}
            className="bg-[var(--color-bg2)] rounded-input border border-[var(--color-hairline)] p-2 flex items-center gap-1.5"
          >
            <span
              className="w-4 h-4 rounded-input flex items-center justify-center flex-shrink-0"
              style={{ background: `rgb(${p.rgb} / 0.15)` }}
            >
              <span className="w-1 h-1 rounded-full" style={{ background: `rgb(${p.rgb})` }} />
            </span>
            <span className="text-[10px] text-text-primary leading-tight">{p.label}</span>
          </div>
        ))}
      </div>
    </VisualFrame>
  )
}

function ClinicoAuditMock() {
  const log = [
    { time: '14:32', action: 'Reset de carga aplicado',  patient: 'Lucas P.' },
    { time: '14:28', action: 'Nota anamnese criada',     patient: 'Lucas P.' },
    { time: '11:08', action: 'Plano regenerado',         patient: 'Camila R.' },
    { time: '09:14', action: 'Composição inserida',      patient: 'Ana C.' },
  ]
  return (
    <VisualFrame>
      <div className="flex items-center gap-2 mb-3">
        <ShieldCheck size={11} className="text-brand-primary" />
        <p className="text-[10px] font-semibold uppercase tracking-widest text-text-muted">Audit log · hoje</p>
      </div>
      <ul className="space-y-1.5 text-[11px]">
        {log.map((l) => (
          <li key={l.time + l.action} className="flex items-baseline gap-2">
            <span className="font-mono text-[10px] text-text-muted/70">{l.time}</span>
            <span className="text-text-primary">{l.action}</span>
            <span className="text-text-muted text-[10px] ml-auto">{l.patient}</span>
          </li>
        ))}
      </ul>
    </VisualFrame>
  )
}

function ClinicoContextMock() {
  const sources = [
    { label: 'Anamnese',                hint: 'atualizada há 14d' },
    { label: 'Check-ins diários',       hint: 'últimos 30 dias · 24 itens' },
    { label: 'Histórico de planos',     hint: '3 planos · v3 ativo' },
    { label: 'Stream Apexy Connect',    hint: 'Oura · 14 dias' },
    { label: 'Food logs · Apex Vision', hint: '142 refeições' },
  ]
  return (
    <VisualFrame>
      <div className="flex items-center gap-2 mb-3">
        <Sparkles size={11} className="text-brand-primary" />
        <p className="text-[10px] font-semibold uppercase tracking-widest text-text-muted">Contexto carregado · Lucas Pereira</p>
      </div>
      <ul className="space-y-1.5">
        {sources.map((s) => (
          <li key={s.label} className="flex items-baseline justify-between text-xs">
            <span className="text-text-primary flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-brand-primary" />
              {s.label}
            </span>
            <span className="text-[10px] text-text-muted">{s.hint}</span>
          </li>
        ))}
      </ul>
    </VisualFrame>
  )
}

// ── CFO tour ───────────────────────────────────────────────────────────

function CfoRevenueMock() {
  return (
    <VisualFrame>
      <div className="grid grid-cols-3 gap-3">
        <div>
          <p className="text-[9px] font-semibold uppercase tracking-widest text-text-muted">MTD</p>
          <p className="font-syne text-2xl font-extrabold text-text-primary mt-1">R$ 14.2k</p>
          <p className="text-[10px] text-brand-primary mt-0.5">+18% vs abril</p>
        </div>
        <div>
          <p className="text-[9px] font-semibold uppercase tracking-widest text-text-muted">Pendente</p>
          <p className="font-syne text-2xl font-extrabold text-text-primary mt-1">R$ 7.3k</p>
          <p className="text-[10px] text-text-muted mt-0.5">4 cobranças</p>
        </div>
        <div>
          <p className="text-[9px] font-semibold uppercase tracking-widest text-text-muted">Projeção</p>
          <p className="font-syne text-2xl font-extrabold text-text-primary mt-1">R$ 18.9k</p>
          <p className="text-[10px] text-brand-primary mt-0.5">IA · ±R$ 1.2k</p>
        </div>
      </div>
    </VisualFrame>
  )
}

function CfoInsightsMock() {
  const insights = [
    { icon: TrendingUp, tone: 'var(--color-primary)', text: 'Quintas estão 47% mais vazias que terças. R$ 2.4k/mês em jogo.' },
    { icon: Target,     tone: 'var(--brand-orange)',  text: 'Mercado suporta aumento de 8%. Concorrência cobra +12%.' },
    { icon: Users,      tone: 'var(--brand-purple)',  text: '3 pacientes Master vencem em 30d. R$ 3.6k em risco.' },
  ]
  return (
    <VisualFrame>
      <div className="flex items-center gap-2 mb-3">
        <Sparkles size={11} className="text-brand-primary" />
        <p className="text-[10px] font-semibold uppercase tracking-widest text-text-muted">Insights CFO</p>
      </div>
      <ul className="space-y-2.5">
        {insights.map((i, idx) => {
          const Icon = i.icon
          return (
            <li key={idx} className="flex items-start gap-2 text-xs">
              <Icon size={11} style={{ color: i.tone }} className="flex-shrink-0 mt-0.5" />
              <span className="text-text-primary leading-relaxed">{i.text}</span>
            </li>
          )
        })}
      </ul>
    </VisualFrame>
  )
}

function CfoForecastMock() {
  const points = Array.from({ length: 12 }, (_, i) => {
    const t = i / 11
    return 1 / (1 + Math.exp(-6 * (t - 0.5)))
  })
  const w = 320
  const h = 90
  const max = Math.max(...points)
  const step = w / (points.length - 1)
  const coords = points.map((v, i) => ({ x: i * step, y: h - (v / max) * (h - 10) - 5 }))
  const path = coords.reduce((acc, p, i) => {
    if (i === 0) return `M${p.x},${p.y}`
    const prev = coords[i - 1]
    const cx = (prev.x + p.x) / 2
    return `${acc} Q${cx},${prev.y} ${cx},${(prev.y + p.y) / 2} T${p.x},${p.y}`
  }, '')
  const area = `${path} L${w},${h} L0,${h} Z`

  return (
    <VisualFrame>
      <div className="grid grid-cols-2 gap-3 mb-3">
        <div>
          <p className="text-[9px] font-semibold uppercase tracking-widest text-text-muted">Pacientes</p>
          <p className="font-syne text-xl font-extrabold text-text-primary mt-1">38-52</p>
        </div>
        <div>
          <p className="text-[9px] font-semibold uppercase tracking-widest text-text-muted">Receita</p>
          <p className="font-syne text-xl font-extrabold text-text-primary mt-1">R$ 11.4k</p>
        </div>
      </div>
      <svg width="100%" viewBox={`0 0 ${w} ${h}`} className="overflow-visible">
        <defs>
          <linearGradient id="tour-forecast-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--color-primary)" stopOpacity="0.35" />
            <stop offset="100%" stopColor="var(--color-primary)" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={area} fill="url(#tour-forecast-grad)" />
        <path d={path} fill="none" stroke="var(--color-primary)" strokeWidth={2} strokeLinecap="round" />
      </svg>
    </VisualFrame>
  )
}

// ── Marketplace tour ───────────────────────────────────────────────────

function MarketplaceProfileMock() {
  return (
    <VisualFrame>
      <div className="rounded-card overflow-hidden border border-[var(--color-hairline)]">
        <div
          className="h-12"
          style={{ background: 'linear-gradient(135deg, var(--color-primary) 0%, rgb(var(--color-primary-rgb) / 0.6) 100%)' }}
        />
        <div className="px-4 py-3 bg-[var(--color-bg2)] flex items-start gap-3">
          <div
            className="w-12 h-12 rounded-full flex items-center justify-center font-syne font-extrabold text-on-primary text-sm flex-shrink-0 -mt-7 border-2 border-[var(--color-bg2)]"
            style={{ background: 'var(--color-primary)' }}
          >
            MS
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-syne font-extrabold text-text-primary text-sm">Dra. Marina Silva</p>
            <p className="text-[10px] text-text-muted">Nutri clínica · Curitiba PR</p>
            <div className="flex gap-3 mt-1.5">
              <span className="text-[9px]"><span className="text-text-primary font-bold">380+</span> <span className="text-text-muted">pacientes</span></span>
              <span className="text-[9px]"><span className="text-text-primary font-bold">4.7</span> <span className="text-text-muted">/5</span></span>
              <span className="text-[9px]"><span className="text-text-primary font-bold">9</span> <span className="text-text-muted">anos</span></span>
            </div>
          </div>
        </div>
      </div>
    </VisualFrame>
  )
}

function MarketplaceMatchMock() {
  const leads = [
    { i: 'PM', name: 'Pedro M.',     reason: 'objetivo + região + horários', score: 94, rgb: 'var(--color-primary-rgb)' },
    { i: 'FL', name: 'Fernanda L.',  reason: 'restrição vegetariana',       score: 87, rgb: '212 245 106' },
    { i: 'RS', name: 'Roberto S.',   reason: 'cutting masculino atleta',     score: 82, rgb: '168 85 247' },
  ]
  return (
    <VisualFrame>
      <div className="flex items-center gap-2 mb-3">
        <Target size={11} className="text-brand-primary" />
        <p className="text-[10px] font-semibold uppercase tracking-widest text-text-muted">Matchmaking · 3 leads novos</p>
      </div>
      <ul className="space-y-2">
        {leads.map((l) => (
          <li key={l.i} className="flex items-center gap-2.5">
            <span
              className="w-7 h-7 rounded-full flex items-center justify-center font-syne font-bold text-on-primary text-[10px] flex-shrink-0"
              style={{ background: `rgb(${l.rgb})` }}
            >
              {l.i}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-text-primary leading-tight">{l.name}</p>
              <p className="text-[10px] text-text-muted truncate">{l.reason}</p>
            </div>
            <span
              className="text-[9px] font-syne font-bold rounded-full px-1.5 py-0.5 flex-shrink-0"
              style={{
                background: `rgb(${l.rgb} / 0.15)`,
                color: `rgb(${l.rgb})`,
              }}
            >
              {l.score}%
            </span>
          </li>
        ))}
      </ul>
    </VisualFrame>
  )
}

function MarketplaceFunnelMock() {
  const stages: Array<{ label: string; value: string; pct: number; tone: string }> = [
    { label: 'Visualizações 7d', value: '1.2k', pct: 100, tone: 'var(--color-primary)' },
    { label: 'Quiz iniciado',     value: '186',  pct: 15.5, tone: '212 245 106' },
    { label: 'Match >80%',         value: '47',   pct: 3.9,  tone: '168 85 247' },
    { label: 'Conversão',           value: '8',    pct: 0.66, tone: '245 158 11' },
  ]
  return (
    <VisualFrame>
      <p className="text-[10px] font-semibold uppercase tracking-widest text-text-muted mb-3">Funil de conversão</p>
      <ul className="space-y-2">
        {stages.map((s) => (
          <li key={s.label}>
            <div className="flex items-baseline justify-between mb-1">
              <span className="text-[11px] text-text-muted">{s.label}</span>
              <span className="font-syne text-sm font-extrabold text-text-primary">{s.value}</span>
            </div>
            <div className="h-1 rounded-full bg-[var(--color-bg3)] overflow-hidden">
              <div
                className="h-full rounded-full transition-[width] duration-500"
                style={{
                  width: `${Math.max(2, s.pct)}%`,
                  background: s.tone.startsWith('var') ? s.tone : `rgb(${s.tone})`,
                }}
              />
            </div>
          </li>
        ))}
      </ul>
    </VisualFrame>
  )
}

// Re-export icon helper type so callers don't need a separate lucide import.
export type { LucideIcon }
