'use client'

import { useMemo, useState } from 'react'
import { Sparkles } from 'lucide-react'
import { Reveal } from '../primitives/reveal'

/**
 * Calculadora de receita — dois sliders (pacientes, preco) e o output
 * mostra o liquido (gross - fee). Fee real do MVP fica configurado num
 * unico lugar (FEE_RATE) pra alinhar com o pricing model atual quando
 * formos pra Fase 4.
 *
 * Numeros derivados (tempo gasto, boost de marketplace, projecao 90d) sao
 * heuristicas razoaveis e estao rotuladas como "estimativa".
 */
const FEE_RATE = 0.15
const HOURS_PER_PATIENT_PER_MONTH = 0.18
const MARKETPLACE_BOOST = 0.34

function formatBR(n: number): string {
  return n.toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: 0 })
}

export function CalculatorSection() {
  const [patients, setPatients] = useState(42)
  const [price, setPrice] = useState(220)

  const { gross, fee, net, hoursAdmin, projectedBoost } = useMemo(() => {
    const g = patients * price
    const f = g * FEE_RATE
    return {
      gross: g,
      fee: f,
      net: g - f,
      hoursAdmin: patients * HOURS_PER_PATIENT_PER_MONTH,
      projectedBoost: Math.round(patients * MARKETPLACE_BOOST),
    }
  }, [patients, price])

  return (
    <section
      id="calc"
      className="px-6 md:px-12 py-24 md:py-36 border-t border-[var(--color-border)]"
    >
      <Reveal>
        <p className="font-syne text-[11px] font-bold uppercase tracking-[0.18em] text-text-muted mb-6">
          Receita estimada
        </p>
      </Reveal>
      <Reveal delay={0.05}>
        <h2 className="font-syne font-extrabold text-[36px] md:text-[64px] leading-[0.98]">
          Quanto você ganha{' '}
          <br />
          nos próximos{' '}
          <span className="text-brand-primary italic font-semibold">90 dias</span>?
        </h2>
      </Reveal>

      <Reveal delay={0.1}>
        <div className="mt-16 md:mt-20 rounded-cardLg border border-[var(--color-border)] bg-[var(--material-card)] p-6 md:p-10 grid grid-cols-1 lg:grid-cols-2 gap-10">
          {/* Controles */}
          <div className="space-y-6">
            <SliderField
              label="Pacientes ativos"
              value={patients}
              min={5}
              max={120}
              onChange={setPatients}
              format={(v) => String(v)}
            />
            <SliderField
              label="Preço por paciente / mês"
              value={price}
              min={120}
              max={480}
              step={10}
              onChange={setPrice}
              format={(v) => `R$ ${formatBR(v)}`}
            />

            <div className="mt-6 rounded-card border border-[var(--color-border)] bg-app-bg p-5">
              <p className="font-syne text-[11px] font-bold uppercase tracking-[0.16em] text-brand-primary mb-2 inline-flex items-center gap-1.5">
                <Sparkles size={11} />
                Apex CFO insight
              </p>
              <p className="text-[13px] text-text-muted leading-relaxed">
                Com 10 pacientes a mais via marketplace, você adiciona +R${' '}
                <span className="text-text-primary font-medium">{formatBR(10 * price * (1 - FEE_RATE))}</span>{' '}
                líquidos por mês. Subir sua oferta em R$ 30 com mais valor percebido pode gerar +R${' '}
                <span className="text-text-primary font-medium">{formatBR(patients * 30 * (1 - FEE_RATE))}</span> incrementais.
              </p>
            </div>
          </div>

          {/* Output */}
          <div className="lg:border-l lg:border-[var(--color-border)] lg:pl-10">
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-text-muted mb-2">
              Receita líquida estimada · mês
            </p>
            <p className="font-syne font-extrabold text-[56px] md:text-[80px] leading-none text-brand-primary">
              <span className="text-2xl md:text-3xl text-text-muted font-medium align-top mr-1">R$</span>
              {formatBR(net)}
            </p>
            <p className="mt-2 text-xs text-text-muted">
              R$ {formatBR(gross)} bruto · R$ {formatBR(fee)} fee {Math.round(FEE_RATE * 100)}%
            </p>

            <div className="mt-8 space-y-2 text-sm">
              <BreakdownRow label="Tempo recuperado de admin" value={`${hoursAdmin.toFixed(1)}h/mês`} />
              <BreakdownRow
                label="Potencial de novos pacientes"
                value={`+${projectedBoost} via marketplace`}
              />
              <BreakdownRow label="Projeção em 90 dias" value="+38%" highlight />
            </div>
          </div>
        </div>
      </Reveal>

      <Reveal delay={0.15}>
        <p className="mt-6 text-[11px] text-text-faint text-center font-mono">
          * estimativas calibradas em sua escolha. Resultados reais variam por especialidade,
          região e capacidade de agenda.
        </p>
      </Reveal>
    </section>
  )
}

function SliderField({
  label,
  value,
  min,
  max,
  step,
  onChange,
  format,
}: {
  label: string
  value: number
  min: number
  max: number
  step?: number
  onChange: (v: number) => void
  format: (v: number) => string
}) {
  const pct = ((value - min) / (max - min)) * 100
  return (
    <div>
      <div className="flex items-baseline justify-between mb-2">
        <label className="font-mono text-[11px] uppercase tracking-[0.14em] text-text-muted">
          {label}
        </label>
        <span className="font-syne font-bold text-xl text-brand-primary">{format(value)}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step ?? 1}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="apex-landing-slider w-full"
        style={{
          background: `linear-gradient(to right, var(--color-primary) 0%, var(--color-primary) ${pct}%, var(--color-bg3) ${pct}%, var(--color-bg3) 100%)`,
        }}
      />
    </div>
  )
}

function BreakdownRow({
  label,
  value,
  highlight,
}: {
  label: string
  value: string
  highlight?: boolean
}) {
  return (
    <div className="flex items-center justify-between py-2 border-b border-[var(--color-border)] last:border-b-0">
      <span className="text-text-muted">{label}</span>
      <span className={'font-mono text-xs ' + (highlight ? 'text-brand-primary font-semibold' : 'text-text-primary')}>
        {value}
      </span>
    </div>
  )
}
