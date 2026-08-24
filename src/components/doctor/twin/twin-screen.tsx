'use client'

import Image from 'next/image'
import { useMemo, useState } from 'react'
import { Zap } from 'lucide-react'
import { Btn2, Card2, Pill2, Segmented2, SectionTitle2, WaveChart } from '@/components/ui-2.0'

type Range = 'now' | '7d' | '30d' | '90d'

export interface TwinScreenProps {
  patient: {
    id: string
    name: string
    goal: string | null
    currentWeightKg: number | null
    targetWeightKg: number | null
  }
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

function buildCurve(start: number, end: number, points: number, jitter: () => number) {
  const arr: number[] = []
  for (let i = 0; i < points; i++) {
    const t = i / (points - 1)
    const linear = start + (end - start) * t
    arr.push(Number((linear + (jitter() - 0.5) * 0.15).toFixed(2)))
  }
  return arr
}

const RANGE_LABEL: Record<Range, { points: number; horizon: string }> = {
  now: { points: 4, horizon: 'agora' },
  '7d': { points: 7, horizon: '7 dias' },
  '30d': { points: 13, horizon: '30 dias' },
  '90d': { points: 18, horizon: '90 dias' },
}

export function TwinScreen({ patient }: TwinScreenProps) {
  const [range, setRange] = useState<Range>('30d')
  const seed = hash(patient.id)

  const projection = useMemo(() => {
    const r = rng(seed)
    const cfg = RANGE_LABEL[range]
    const start = patient.currentWeightKg ?? 78.4
    const target = patient.targetWeightKg ?? Math.max(start - 3, 68)
    // Project a fraction of the way toward target based on horizon length.
    const fraction = range === 'now' ? 0.05 : range === '7d' ? 0.15 : range === '30d' ? 0.45 : 0.85
    const end = Number((start + (target - start) * fraction).toFixed(2))
    return {
      values: buildCurve(start, end, cfg.points, r),
      end,
      delta: Number((end - start).toFixed(2)),
    }
  }, [seed, range, patient.currentWeightKg, patient.targetWeightKg])

  const simulations = useMemo(() => {
    const r = rng(seed ^ 0xdeadbeef)
    const opts = [
      { name: 'E se subir kcal pra 2400?', delta: '+0.8kg massa em 4 sem', tone: 'success' as const },
      { name: 'E se cortar carbo no jantar?', delta: '-0.4% gordura · sono melhor', tone: 'success' as const },
      { name: 'E se pular treino quinta?', delta: '-3.2% volume sem · neutro 30d', tone: 'warning' as const },
      { name: 'E se aumentar proteina pra 2g/kg?', delta: '+0.6kg massa em 6 sem', tone: 'success' as const },
      { name: 'E se reduzir cardio pra 2x?', delta: '-1.1% gordura · recuperação melhor', tone: 'success' as const },
    ]
    // Pick 3 deterministic ones based on seed
    return opts.slice(Math.floor(r() * 2), Math.floor(r() * 2) + 3)
  }, [seed])

  return (
    <div data-design="2.0" className="px-4 md:px-6 py-6 md:py-8 max-w-screen-2xl mx-auto flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-syne text-[26px] md:text-[34px] font-extrabold text-text-primary leading-[1.05] inline-flex items-center gap-3 flex-wrap">
            Apex Twin
            <Pill2 tone="accent" soft size="xs">BETA · GÊMEO DIGITAL</Pill2>
          </h1>
          <p className="text-sm text-text-muted mt-1">
            {patient.name} · modelo metabólico personalizado · refinamento contínuo
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Segmented2<Range>
            value={range}
            onChange={setRange}
            options={[
              { value: 'now', label: 'Agora' },
              { value: '7d', label: '7d' },
              { value: '30d', label: '30d' },
              { value: '90d', label: '90d' },
            ]}
          />
          <Btn2 tone="primary" size="sm" icon={<Zap size={13} />}>
            Simular cenário
          </Btn2>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[380px_1fr] gap-3.5">
        <TwinAvatar />

        <div className="flex flex-col gap-3.5">
          <Card2>
            <SectionTitle2 accessory={<Pill2 tone="accent" soft size="xs">PREVISÃO {RANGE_LABEL[range].horizon.toUpperCase()}</Pill2>}>
              Curva preditiva
            </SectionTitle2>
            <div className="overflow-hidden rounded-input">
              <WaveChart
                values={projection.values}
                width={580}
                height={120}
                color="var(--color-primary)"
                highlight={Math.floor(projection.values.length / 3)}
                className="w-full"
              />
            </div>
            <p className="text-xs text-text-muted mt-2.5 leading-relaxed">
              Mantendo protocolo atual:{' '}
              <strong className="text-brand-primary font-mono">
                {projection.end.toFixed(1)}kg em {RANGE_LABEL[range].horizon}
              </strong>{' '}
              · {projection.delta < 0 ? 'perda' : 'ganho'} de {Math.abs(projection.delta).toFixed(1)}kg · IC95% ±0.4kg
            </p>
          </Card2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <Card2>
              <SectionTitle2>Simulações ativas</SectionTitle2>
              {simulations.map((sim, i) => (
                <div
                  key={sim.name}
                  className={
                    'py-2.5 ' + (i ? 'border-t border-[var(--color-border)]' : '')
                  }
                >
                  <p className="text-[12.5px] font-medium text-text-primary">{sim.name}</p>
                  <p
                    className="text-[11px] mt-0.5"
                    style={{
                      color:
                        sim.tone === 'success'
                          ? 'var(--brand-teal)'
                          : 'var(--brand-orange)',
                    }}
                  >
                    ↳ {sim.delta}
                  </p>
                </div>
              ))}
            </Card2>
            <Card2>
              <SectionTitle2>Modelo · entradas</SectionTitle2>
              <ul className="text-[11.5px] leading-[1.8] text-text-muted">
                <li>● Apexy Connect · Oura ring (HRV, sono)</li>
                <li>● 142 food-logs (Apex Vision)</li>
                <li>● 47 check-ins diários</li>
                <li>● Bioimpedância (3 medições)</li>
                <li>● Anamnese + exames laboratoriais</li>
              </ul>
              <Btn2 tone="ghost" size="sm" full className="mt-2.5">
                Ver explicabilidade
              </Btn2>
            </Card2>
          </div>
        </div>
      </div>
    </div>
  )
}

function TwinAvatar() {
  return (
    <Card2 padded={false} className="relative overflow-hidden aspect-[3/4] min-h-[420px]">
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(60% 80% at 50% 30%, rgb(var(--color-primary-rgb) / 0.12) 0%, var(--color-bg2) 60%)',
        }}
      />
      <Image
        src="/visuals/apex-digital-twin.webp"
        alt=""
        fill
        sizes="(min-width: 1024px) 380px, 100vw"
        className="relative z-10 object-cover object-center"
        priority={false}
      />
      <div className="absolute inset-0 z-20 bg-[linear-gradient(180deg,rgba(0,0,0,0.02)_0%,rgba(0,0,0,0.2)_68%,rgba(0,0,0,0.62)_100%)]" />
      <div className="absolute inset-0 z-20 ring-1 ring-inset ring-white/5" />

      <div className="absolute bottom-3.5 left-3.5 right-3.5 z-30 flex justify-between items-center text-[10px] text-text-muted font-syne tracking-[0.14em]">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-[var(--brand-teal)] animate-pulse" />
          VIVO · ATUALIZADO 2s ATRÁS
        </span>
        <span>v1.42</span>
      </div>
    </Card2>
  )
}
