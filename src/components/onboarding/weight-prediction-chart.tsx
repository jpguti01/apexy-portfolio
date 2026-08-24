'use client';

import { useMemo } from 'react';
import dynamic from 'next/dynamic';
import { CalendarDays, Flag, Sparkles } from 'lucide-react';
import {
  classifyPace,
  predictWeightCurve,
  type Goal,
  type PaceLevel,
} from '@/lib/onboarding/weight-prediction';

const AreaChart = dynamic(() => import('recharts').then((m) => m.AreaChart), { ssr: false });
const Area = dynamic(() => import('recharts').then((m) => m.Area), { ssr: false });
const Line = dynamic(() => import('recharts').then((m) => m.Line), { ssr: false });
const XAxis = dynamic(() => import('recharts').then((m) => m.XAxis), { ssr: false });
const YAxis = dynamic(() => import('recharts').then((m) => m.YAxis), { ssr: false });
const CartesianGrid = dynamic(() => import('recharts').then((m) => m.CartesianGrid), { ssr: false });
const Tooltip = dynamic(() => import('recharts').then((m) => m.Tooltip), { ssr: false });
const ReferenceDot = dynamic(() => import('recharts').then((m) => m.ReferenceDot), { ssr: false });
const ResponsiveContainer = dynamic(
  () => import('recharts').then((m) => m.ResponsiveContainer),
  { ssr: false }
);

interface Props {
  currentWeightKg: number;
  targetWeightKg: number;
  targetDate: Date;
  goal: Goal;
  pace?: PaceLevel;
  unit?: 'kg' | 'lb';
}

const KG_TO_LB = 2.2046226218;

function displayWeight(weightKg: number, unit: Props['unit']): number {
  return unit === 'lb' ? weightKg * KG_TO_LB : weightKg;
}

export function WeightPredictionChart({
  currentWeightKg,
  targetWeightKg,
  targetDate,
  goal,
  pace: providedPace,
  unit = 'kg',
}: Props) {
  const curve = useMemo(
    () => predictWeightCurve({ currentWeightKg, targetWeightKg, targetDate, goal }),
    [currentWeightKg, targetWeightKg, targetDate, goal]
  );

  const data = curve.map((point) => ({
    week: point.weekIndex,
    weight: displayWeight(point.weight, unit),
    range: [
      displayWeight(point.rangeLow, unit),
      displayWeight(point.rangeHigh, unit),
    ],
    label: point.date.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }),
  }));
  const yValues = data.flatMap((point) => point.range);
  const dataRange = Math.max(1.6, Math.max(...yValues) - Math.min(...yValues));
  const padding = Math.max(unit === 'lb' ? 1.5 : 0.8, dataRange * 0.18);
  const minY = Math.floor((Math.min(...yValues) - padding) * 2) / 2;
  const maxY = Math.ceil((Math.max(...yValues) + padding) * 2) / 2;
  const last = data.at(-1);
  const milestoneWeek = Math.min(4, curve.length - 1);
  const milestone = data[milestoneWeek];
  const ticks = [...new Set([0, milestoneWeek, Math.round((curve.length - 1) / 2), curve.length - 1])];
  const maintaining = Math.abs(targetWeightKg - currentWeightKg) < 0.1;
  const pace = providedPace ?? classifyPace(
    currentWeightKg,
    targetWeightKg,
    Math.max(1, curve.length - 1),
    goal
  );

  return (
    <section className="min-w-0 border-t border-border-subtle pt-5 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <p className="label-eyebrow mb-1.5 flex items-center gap-2 text-brand-primary">
            <Sparkles size={13} aria-hidden />
            Projeção da Apexy
          </p>
          <p className="text-sm text-text-muted">
            Faixa estimada, recalibrada com seu progresso real.
          </p>
        </div>
        <div className="shrink-0 rounded-full border border-brand-primary/30 bg-brand-primary/10 px-3 py-1.5 text-xs font-semibold text-brand-primary">
          Meta {displayWeight(targetWeightKg, unit).toFixed(1)} {unit}
        </div>
      </div>

      <div className="h-60 w-full md:h-72" aria-label="Gráfico de previsão de peso">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 18, right: 18, left: -4, bottom: 2 }}>
            <defs>
              <linearGradient id="goalLine" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#f8ffe1" />
                <stop offset="100%" stopColor="#d4f56a" />
              </linearGradient>
              <linearGradient id="confidenceBand" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#d4f56a" stopOpacity={0.22} />
                <stop offset="100%" stopColor="#d4f56a" stopOpacity={0.03} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
            <XAxis
              dataKey="week"
              ticks={ticks}
              tickFormatter={(week) => week === 0 ? 'Hoje' : `${week} sem`}
              stroke="#8f969f"
              fontSize={11}
              tickLine={false}
              axisLine={{ stroke: 'rgba(255,255,255,0.08)' }}
            />
            <YAxis
              stroke="#8f969f"
              fontSize={11}
              tickLine={false}
              axisLine={false}
              width={42}
              domain={[minY, maxY]}
              tickFormatter={(value) => `${Number(value).toFixed(0)}`}
            />
            <Tooltip
              cursor={{ stroke: 'rgba(212,245,106,0.25)', strokeWidth: 1 }}
              contentStyle={{
                background: 'rgba(8, 10, 12, 0.96)',
                border: '1px solid rgba(212,245,106,0.22)',
                borderRadius: 8,
                color: '#f7f8f2',
              }}
              labelFormatter={(week) => week === 0 ? 'Hoje' : `Semana ${week}`}
              formatter={(value, name) => name === 'weight'
                ? [`${Number(value).toFixed(1)} ${unit}`, 'Peso previsto']
                : null}
            />
            <Area
              type="monotone"
              dataKey="range"
              stroke="none"
              fill="url(#confidenceBand)"
              isAnimationActive
              animationDuration={420}
              activeDot={false}
            />
            <Line
              type="monotone"
              dataKey="weight"
              stroke="url(#goalLine)"
              strokeWidth={3}
              dot={false}
              activeDot={{ r: 5, stroke: '#f8ffe1', strokeWidth: 2, fill: '#10130b' }}
              isAnimationActive
              animationDuration={420}
            />
            {last && (
              <ReferenceDot
                x={last.week}
                y={last.weight}
                r={5}
                fill="#d4f56a"
                stroke="#f8ffe1"
                strokeWidth={2}
              />
            )}
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        <div className="flex min-w-0 items-center gap-3 border-t border-border-subtle py-3">
          <CalendarDays size={17} className="shrink-0 text-brand-primary" aria-hidden />
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase text-text-muted">Em {milestoneWeek} semanas</p>
            <p className="truncate text-sm font-semibold text-text-primary">
              {(milestone?.weight ?? displayWeight(currentWeightKg, unit)).toFixed(1)} {unit}
            </p>
          </div>
        </div>
        <div className="flex min-w-0 items-center gap-3 border-t border-border-subtle py-3">
          <Flag size={17} className="shrink-0 text-brand-primary" aria-hidden />
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase text-text-muted">Meta estimada</p>
            <p className="truncate text-sm font-semibold text-text-primary">
              {last?.label} · {maintaining ? 'estabilidade' : `${last?.weight.toFixed(1)} ${unit}`}
            </p>
          </div>
        </div>
      </div>

      <p className="mt-1 text-xs leading-5 text-text-muted">
        {maintaining
          ? 'O foco será manter uma faixa estável enquanto composição, força e hábitos evoluem.'
          : pace === 'aggressive'
            ? 'A meta foi mantida para comparação, mas o prazo pede revisão profissional antes de gerar o plano.'
            : 'A curva mostra uma tendência, não uma promessa: sono, adesão e metabolismo alteram o ritmo.'}
      </p>
    </section>
  );
}
