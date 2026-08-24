'use client'

import { Sparkles, TrendingUp, Wallet } from 'lucide-react'
import { ProScreenShell } from '../pro-screen-shell'
import type { BillingModel, PixKeyType, ProForm } from '../types'

const PIX_TYPE_LABELS: Array<{ key: Exclude<PixKeyType, ''>; label: string }> = [
  { key: 'cpf', label: 'CPF' },
  { key: 'cnpj', label: 'CNPJ' },
  { key: 'email', label: 'E-mail' },
  { key: 'phone', label: 'Telefone' },
  { key: 'random', label: 'Aleatória' },
]

const PIX_PLACEHOLDER: Record<Exclude<PixKeyType, ''>, string> = {
  cpf: '000.000.000-00',
  cnpj: '00.000.000/0000-00',
  email: 'voce@exemplo.com',
  phone: '+5511999999999',
  random: 'uuid 8-4-4-4-12',
}

function pixIsValid(key: string, type: PixKeyType): boolean {
  if (!type || !key.trim()) return false
  const k = key.trim()
  switch (type) {
    case 'cpf':
      return k.replace(/\D/g, '').length === 11
    case 'cnpj':
      return k.replace(/\D/g, '').length === 14
    case 'email':
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(k)
    case 'phone': {
      const d = k.replace(/\D/g, '').length
      return d >= 10 && d <= 13
    }
    case 'random':
      return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(k)
  }
  return false
}

interface Props {
  form: ProForm
  setField: <K extends keyof ProForm>(k: K, v: ProForm[K]) => void
  onNext: () => void
  onBack: () => void
}

const MIN_PRICE = 100
const MAX_PRICE = 350
const SUGGESTED_PRICE = 220

const BILLING_MODELS: Array<{ key: BillingModel; label: string; sub: string }> = [
  { key: 'monthly',              label: 'Mensal recorrente', sub: 'Padrão · pacote 2x consulta + chat' },
  { key: 'pay_per_consultation', label: 'Pay-per-consulta',   sub: 'R$ 280 por sessão' },
  { key: 'package_3m',           label: 'Pacote 3 meses',     sub: 'R$ 580 · -12% off' },
]

export function ProPricingScreen({ form, setField, onNext, onBack }: Props) {
  return (
    <ProScreenShell
      step={4}
      totalSteps={5}
      onBack={onBack}
      leftPanel={<PricingSuggestion form={form} setField={setField} />}
      rightPanel={<ForecastPanel form={form} setField={setField} onNext={onNext} />}
    />
  )
}

function PricingSuggestion({
  form,
  setField,
}: {
  form: ProForm
  setField: <K extends keyof ProForm>(k: K, v: ProForm[K]) => void
}) {
  const fee = (form.price_brl * 0.08).toFixed(1)

  return (
    <div className="relative z-10 w-full max-w-md mt-8">
      <p className="label-uppercase font-syne text-[10px] font-bold text-text-muted mb-2">
        Passo 4 de 5 · Apex CFO
      </p>
      <h2 className="font-syne font-extrabold text-text-primary text-[28px] md:text-[34px] leading-[1.05]">
        Quanto cobrar?
        <br />
        A IA já sabe.
      </h2>
      <p className="text-sm text-text-muted mt-3 leading-relaxed">
        Cruzamos sua especialidade, cidade, anos de experiência e demanda atual de pacientes. Você pode ajustar — Apex re-calcula seu volume previsto.
      </p>

      <div className="mt-8 bg-[var(--material-card)] border border-[var(--color-border)] rounded-card p-5">
        <p className="text-[10px] font-syne font-bold uppercase tracking-widest text-brand-primary inline-flex items-center gap-1">
          <Sparkles size={11} /> Apex CFO · Sugestão
        </p>

        <p className="font-syne text-[56px] md:text-[72px] font-extrabold text-text-primary leading-none mt-3">
          R$ <span className="text-brand-primary">{form.price_brl}</span>
          <span className="text-base text-text-muted font-medium ml-2">/mês · paciente</span>
        </p>

        <div className="mt-5 space-y-2 text-xs">
          <Row label="Mediana SP — Nutri 5-10 anos" value="R$ 180-260" />
          <Row label="Especialidade hipertrofia (premium)" value="+R$ 30" tone="positive" />
          <Row label={`Marketplace fee · 8%`} value={`-R$ ${fee}`} tone="negative" />
        </div>

        <div className="mt-5">
          <input
            type="range"
            min={MIN_PRICE}
            max={MAX_PRICE}
            step={10}
            value={form.price_brl}
            onChange={(e) => setField('price_brl', Number(e.target.value))}
            className="w-full accent-brand-primary"
          />
          <div className="flex justify-between text-[10px] text-text-muted mt-1 font-mono">
            <span>R$ {MIN_PRICE}</span>
            <span className="text-brand-primary font-bold">R$ {form.price_brl}</span>
            <span>R$ {MAX_PRICE}</span>
          </div>
          {form.price_brl !== SUGGESTED_PRICE && (
            <button
              type="button"
              onClick={() => setField('price_brl', SUGGESTED_PRICE)}
              className="text-[10px] text-brand-primary hover:underline mt-2"
            >
              ↺ Voltar à sugestão (R$ {SUGGESTED_PRICE})
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

function Row({ label, value, tone }: { label: string; value: string; tone?: 'positive' | 'negative' }) {
  const color = tone === 'positive' ? 'text-brand-primary' : tone === 'negative' ? 'text-[var(--brand-orange)]' : 'text-text-primary'
  return (
    <div className="flex items-center justify-between py-1 border-b border-[var(--color-hairline)] last:border-0">
      <span className="text-text-muted">{label}</span>
      <span className={`font-medium font-mono ${color}`}>{value}</span>
    </div>
  )
}

function ForecastPanel({
  form,
  setField,
  onNext,
}: {
  form: ProForm
  setField: <K extends keyof ProForm>(k: K, v: ProForm[K]) => void
  onNext: () => void
}) {
  // Forecast scales softly with chosen price (lower price = more patients).
  const ratio = (MAX_PRICE - form.price_brl) / (MAX_PRICE - MIN_PRICE)
  const minPatients = Math.round(20 + ratio * 30)
  const maxPatients = Math.round(35 + ratio * 30)
  const monthlyRevenue = ((minPatients + maxPatients) / 2) * form.price_brl

  return (
    <div className="max-w-md w-full mt-8">
      <p className="label-uppercase font-syne text-[10px] font-bold text-text-muted mb-3">
        Previsão 90 dias · Apex Twin
      </p>

      <div className="bg-[var(--material-card)] border border-[var(--color-border)] rounded-card p-5 mb-5">
        <div className="grid grid-cols-2 gap-4 mb-5">
          <div>
            <p className="label-uppercase font-syne text-[9px] text-text-muted">Pacientes previstos</p>
            <p className="font-syne text-3xl font-extrabold text-text-primary mt-1">
              {minPatients}-{maxPatients}
            </p>
            <p className="text-[10px] text-brand-primary mt-1">via marketplace</p>
          </div>
          <div>
            <p className="label-uppercase font-syne text-[9px] text-text-muted">Receita mensal</p>
            <p className="font-syne text-3xl font-extrabold text-text-primary mt-1">
              R$ {(monthlyRevenue / 1000).toFixed(1)}k
            </p>
            <p className="text-[10px] text-brand-primary mt-1 inline-flex items-center gap-1">
              <TrendingUp size={9} /> líquido após fee
            </p>
          </div>
        </div>

        <p className="label-uppercase font-syne text-[9px] text-text-muted mb-2">Crescimento projetado</p>
        <ForecastChart points={generateGrowthCurve(monthlyRevenue)} />
      </div>

      {/* Modelo de cobrança */}
      <p className="label-uppercase font-syne text-[10px] font-bold text-text-muted mb-2">
        Modelo de cobrança
      </p>
      <div className="space-y-2">
        {BILLING_MODELS.map((m) => {
          const active = form.billing_model === m.key
          return (
            <button
              key={m.key}
              type="button"
              onClick={() => setField('billing_model', m.key)}
              className={
                'w-full flex items-center gap-3 p-3 rounded-card border text-left transition-colors ' +
                (active
                  ? 'bg-brand-primary-soft-10 border-brand-primary'
                  : 'bg-[var(--material-card)] border-[var(--color-border)] hover:border-[var(--color-border-mid)]')
              }
            >
              <span
                className={
                  'w-4 h-4 rounded-full border-2 flex-shrink-0 flex items-center justify-center ' +
                  (active ? 'border-brand-primary' : 'border-[var(--color-border-mid)]')
                }
              >
                {active && <span className="w-2 h-2 rounded-full bg-brand-primary" />}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-text-primary">{m.label}</p>
                <p className="text-[11px] text-text-muted mt-0.5">{m.sub}</p>
              </div>
            </button>
          )
        })}
      </div>

      {/* PIX — obrigatório pra receber */}
      <div className="mt-6 bg-[var(--material-card)] border border-[var(--color-border)] rounded-card p-5">
        <p className="text-[10px] font-syne font-bold uppercase tracking-widest text-brand-primary inline-flex items-center gap-1">
          <Wallet size={11} /> Onde você recebe
        </p>
        <p className="text-sm text-text-primary mt-2 leading-relaxed">
          Sua chave PIX recebe os repasses automáticos. Sem ela, sua parte fica acumulada no saldo Apexy.
        </p>

        <div className="mt-4 space-y-3">
          <div>
            <label className="label-uppercase font-syne text-[10px] font-bold text-text-muted mb-1.5 block">
              Tipo da chave
            </label>
            <select
              value={form.payout_pix_key_type}
              onChange={(e) => setField('payout_pix_key_type', e.target.value as PixKeyType)}
              className="w-full bg-[var(--material-control)] border border-[var(--color-border)] rounded-input px-3 py-2.5 text-sm text-text-primary outline-none focus:border-brand-primary-soft-50"
            >
              <option value="">Escolha…</option>
              {PIX_TYPE_LABELS.map((t) => (
                <option key={t.key} value={t.key}>{t.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label-uppercase font-syne text-[10px] font-bold text-text-muted mb-1.5 block">
              Chave PIX
            </label>
            <input
              type="text"
              value={form.payout_pix_key}
              onChange={(e) => setField('payout_pix_key', e.target.value)}
              placeholder={form.payout_pix_key_type ? PIX_PLACEHOLDER[form.payout_pix_key_type as Exclude<PixKeyType, ''>] : 'Selecione o tipo primeiro'}
              disabled={!form.payout_pix_key_type}
              className="w-full bg-[var(--material-control)] border border-[var(--color-border)] rounded-input px-3 py-2.5 text-sm text-text-primary placeholder:text-text-muted outline-none focus:border-brand-primary-soft-50 disabled:opacity-50"
            />
          </div>
        </div>
      </div>

      <div className="mt-10 flex justify-end">
        <button
          type="button"
          onClick={onNext}
          disabled={!pixIsValid(form.payout_pix_key, form.payout_pix_key_type)}
          className="apex-cta-pill apex-cta-pill-primary disabled:opacity-50"
        >
          Continuar →
        </button>
      </div>
    </div>
  )
}

function generateGrowthCurve(monthlyRevenue: number): number[] {
  // 12 weeks growth — soft S-curve scaled to monthly revenue
  const max = monthlyRevenue
  return Array.from({ length: 12 }, (_, i) => {
    const t = i / 11
    const sigmoid = 1 / (1 + Math.exp(-6 * (t - 0.5)))
    return max * sigmoid * 1.05
  })
}

function ForecastChart({ points }: { points: number[] }) {
  const width = 320
  const height = 80
  const max = Math.max(...points)
  const min = Math.min(...points)
  const range = max - min || 1
  const step = width / Math.max(points.length - 1, 1)
  const coords = points.map((v, i) => ({
    x: i * step,
    y: height - ((v - min) / range) * (height - 10) - 5,
  }))

  const path = coords.reduce((acc, p, i) => {
    if (i === 0) return `M${p.x},${p.y}`
    const prev = coords[i - 1]
    const cx = (prev.x + p.x) / 2
    return `${acc} Q${cx},${prev.y} ${cx},${(prev.y + p.y) / 2} T${p.x},${p.y}`
  }, '')

  const areaPath = `${path} L${width},${height} L0,${height} Z`

  return (
    <svg width="100%" viewBox={`0 0 ${width} ${height}`} className="overflow-visible">
      <defs>
        <linearGradient id="forecast-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--color-primary)" stopOpacity="0.35" />
          <stop offset="100%" stopColor="var(--color-primary)" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={areaPath} fill="url(#forecast-grad)" />
      <path d={path} fill="none" stroke="var(--color-primary)" strokeWidth={2} strokeLinecap="round" />
    </svg>
  )
}
