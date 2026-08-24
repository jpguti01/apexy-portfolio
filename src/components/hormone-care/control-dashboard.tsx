'use client';

import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Brain,
  CalendarClock,
  CheckCircle2,
  Droplets,
  FlaskConical,
  HeartPulse,
  RotateCw,
  ShieldCheck,
  Sparkles,
  Syringe,
  TestTube2,
} from 'lucide-react';
import type { HormoneCheckin, HormoneLabExam, HormoneTherapy } from '@/lib/hormone-care/types';
import { cn } from '@/lib/utils';

type Props = {
  therapies: HormoneTherapy[];
  checkins: HormoneCheckin[];
  labExams: HormoneLabExam[];
};

const SPOTS = [
  { id: 'deltoide_e', label: 'Deltoide E', side: 'Frente', x: '34%', y: '24%' },
  { id: 'deltoide_d', label: 'Deltoide D', side: 'Frente', x: '66%', y: '24%' },
  { id: 'vasto_e', label: 'Vasto E', side: 'Frente', x: '42%', y: '70%' },
  { id: 'vasto_d', label: 'Vasto D', side: 'Frente', x: '58%', y: '70%' },
  { id: 'gluteo_e', label: 'Glúteo E', side: 'Costas', x: '42%', y: '52%' },
  { id: 'gluteo_d', label: 'Glúteo D', side: 'Costas', x: '58%', y: '52%' },
] as const;

const MARKERS = [
  {
    key: 'testosteroneTotal',
    label: 'Testosterona total',
    short: 'TT',
    color: '#ccff4d',
    aliases: ['testosterona total', 'testosterone total', 'testosterone_total'],
  },
  {
    key: 'testosteroneFree',
    label: 'Testosterona livre',
    short: 'TL',
    color: '#00d0ff',
    aliases: ['testosterona livre', 'testosterone free', 'testosterone_free'],
  },
  {
    key: 'estradiol',
    label: 'Estradiol (E2)',
    short: 'E2',
    color: '#a855f7',
    aliases: ['estradiol', 'e2'],
  },
  {
    key: 'hematocrit',
    label: 'Hematócrito',
    short: 'Ht',
    color: '#facc15',
    aliases: ['hematocrito', 'hematócrito', 'hematocrit', 'ht'],
  },
  {
    key: 'hdl',
    label: 'HDL',
    short: 'HDL',
    color: '#d4f56a',
    aliases: ['hdl', 'colesterol hdl'],
  },
  {
    key: 'ldl',
    label: 'LDL',
    short: 'LDL',
    color: '#fb923c',
    aliases: ['ldl', 'colesterol ldl'],
  },
  {
    key: 'ast',
    label: 'AST/TGO',
    short: 'AST',
    color: '#94a3b8',
    aliases: ['ast', 'tgo'],
  },
  {
    key: 'alt',
    label: 'ALT/TGP',
    short: 'ALT',
    color: '#e879f9',
    aliases: ['alt', 'tgp'],
  },
] as const;

type MarkerKey = (typeof MARKERS)[number]['key'];
type MarkerPoint = { date: string; value: number };
type MarkerSeries = Record<MarkerKey, MarkerPoint[]>;

export function HormoneControlDashboard({ therapies, checkins, labExams }: Props) {
  const activeTherapies = therapies.filter((therapy) => therapy.active);
  const markerSeries = useMemo(() => buildMarkerSeries(labExams), [labExams]);
  const latestCheckin = checkins[0] ?? null;

  return (
    <section className="space-y-5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-brand-primary">
            <Sparkles size={14} />
            Hormonal 2.0
          </p>
          <h2 className="mt-2 font-syne text-2xl font-bold text-text-primary">Painel de saúde e performance</h2>
          <p className="mt-1 max-w-3xl text-sm leading-relaxed text-text-muted">
            Agenda de uso, exames e biofeedback em uma visão só. A Apex organiza dados declarados e não prescreve ciclos, doses ou ajustes.
          </p>
        </div>
        <span className="w-fit rounded-full border border-brand-primary/25 bg-brand-primary/8 px-3 py-1 text-[11px] font-semibold text-brand-primary">
          Dados para conversar com seu profissional
        </span>
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.05fr)_minmax(360px,0.95fr)]">
        <SmartScheduleCard therapies={activeTherapies} />
        <MarkerVaultCard labExams={labExams} series={markerSeries} />
        <BiofeedbackCard latest={latestCheckin} />
      </div>
    </section>
  );
}

function SmartScheduleCard({ therapies }: { therapies: HormoneTherapy[] }) {
  const [selectedSpot, setSelectedSpot] = useState<(typeof SPOTS)[number]['id']>('deltoide_e');
  const injectableTherapies = therapies.filter((therapy) => therapy.route === 'injectable');
  const primaryTherapy = therapies[0] ?? null;
  const projected = primaryTherapy ? projectDose(primaryTherapy) : null;
  const selectedSpotData = SPOTS.find((spot) => spot.id === selectedSpot) ?? SPOTS[0];

  return (
    <article className="rounded-card border border-[var(--color-border)] bg-surface p-5">
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div>
          <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-brand-primary">
            <CalendarClock size={15} />
            Smart schedule
          </p>
          <h3 className="mt-2 font-syne text-xl font-bold text-text-primary">Calendário de doses</h3>
          <p className="mt-1 max-w-xl text-sm leading-relaxed text-text-muted">
            A linha do tempo usa a frequência registrada para estimar a próxima data. Qualquer alteração deve ser revisada com profissional habilitado.
          </p>
        </div>
        <div className="rounded-input theme-subpanel px-3 py-2 text-xs text-text-muted">
          {therapies.length} terapia{therapies.length === 1 ? '' : 's'} ativa{therapies.length === 1 ? '' : 's'}
        </div>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-[minmax(0,1fr)_260px]">
        <div className="space-y-3">
          {primaryTherapy ? (
            <div className="rounded-card border border-brand-primary/25 bg-brand-primary/5 p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-text-muted">Registro principal</p>
                  <h4 className="mt-1 font-syne text-lg font-bold text-text-primary">{primaryTherapy.name}</h4>
                  <p className="mt-1 text-xs text-text-muted">
                    {primaryTherapy.frequency_label || 'Frequência ainda não informada'} · {primaryTherapy.medically_prescribed ? 'Prescrita' : 'Declarada'}
                  </p>
                </div>
                <Syringe size={22} className="text-brand-primary" />
              </div>

              <div className="mt-4 grid gap-2 sm:grid-cols-3">
                <ScheduleMetric label="Último marco" value={projected?.last ? formatDate(projected.last) : formatDate(primaryTherapy.started_on)} />
                <ScheduleMetric label="Próxima projeção" value={projected?.next ? formatDate(projected.next) : 'Informe frequência'} strong />
                <ScheduleMetric label="Intervalo" value={projected ? `${projected.intervalDays} dia${projected.intervalDays === 1 ? '' : 's'}` : 'Pendente'} />
              </div>
            </div>
          ) : (
            <div className="rounded-card border border-dashed border-[var(--color-border)] bg-[var(--theme-subpanel-bg)] p-5">
              <Syringe size={22} className="text-text-muted" />
              <h4 className="mt-3 font-syne text-base font-bold text-text-primary">Nenhuma terapia registrada</h4>
              <p className="mt-1 text-sm text-text-muted">
                Cadastre uma terapia prescrita/declarada para liberar projeção de datas e acompanhamento de rotina.
              </p>
            </div>
          )}

          <div className="rounded-card theme-subpanel p-4">
            <div className="flex items-start gap-3">
              <ShieldCheck size={18} className="mt-0.5 text-brand-primary" />
              <div>
                <h4 className="font-syne text-sm font-bold text-text-primary">Modo segurança ativo</h4>
                <p className="mt-1 text-xs leading-relaxed text-text-muted">
                  O painel registra histórico e sintomas. Ele não calcula doses, não monta ciclos e não substitui consulta.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-card theme-subpanel-strong p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-text-muted">Rotação de spots</p>
              <h4 className="mt-1 font-syne text-sm font-bold text-text-primary">
                {injectableTherapies.length > 0 ? selectedSpotData.label : 'Disponível para injetáveis'}
              </h4>
            </div>
            <RotateCw size={16} className="text-brand-primary" />
          </div>

          <div className="relative mx-auto mt-4 h-[260px] w-full max-w-[220px]">
            <div className="absolute left-1/2 top-2 h-10 w-10 -translate-x-1/2 rounded-full border border-white/15 bg-white/5" />
            <div className="absolute left-1/2 top-14 h-[132px] w-[86px] -translate-x-1/2 rounded-[44px] border border-brand-primary/20 bg-[radial-gradient(circle_at_50%_22%,rgba(204,255,77,0.18),rgba(255,255,255,0.04)_48%,rgba(0,0,0,0.2))]" />
            <div className="absolute left-[45%] top-[178px] h-[70px] w-5 rounded-full border border-white/10 bg-white/5" />
            <div className="absolute right-[45%] top-[178px] h-[70px] w-5 rounded-full border border-white/10 bg-white/5" />
            <div className="absolute left-[20%] top-[68px] h-[86px] w-4 rotate-[18deg] rounded-full border border-white/10 bg-white/5" />
            <div className="absolute right-[20%] top-[68px] h-[86px] w-4 -rotate-[18deg] rounded-full border border-white/10 bg-white/5" />
            {SPOTS.map((spot) => {
              const selected = selectedSpot === spot.id;
              return (
                <button
                  key={spot.id}
                  type="button"
                  disabled={injectableTherapies.length === 0}
                  aria-pressed={selected}
                  title={`${spot.label} · ${spot.side}`}
                  onClick={() => setSelectedSpot(spot.id)}
                  className={cn(
                    'absolute h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border transition-all',
                    selected
                      ? 'border-brand-primary bg-brand-primary shadow-[0_0_18px_rgba(204,255,77,0.7)]'
                      : 'border-white/25 bg-black/60 hover:border-brand-primary/60',
                    injectableTherapies.length === 0 && 'cursor-not-allowed opacity-30',
                  )}
                  style={{ left: spot.x, top: spot.y }}
                />
              );
            })}
          </div>

          <p className="mt-3 text-xs leading-relaxed text-text-muted">
            {injectableTherapies.length > 0
              ? `Use o mapa como lembrete visual para alternar locais declarados. Selecionado: ${selectedSpotData.side}.`
              : 'Quando houver uma terapia injetável ativa, este mapa ajuda a planejar a rotação visual dos locais.'}
          </p>
        </div>
      </div>
    </article>
  );
}

function ScheduleMetric({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="rounded-input theme-subpanel p-3">
      <p className="text-[10px] font-semibold uppercase text-text-muted">{label}</p>
      <p className={cn('mt-1 font-syne text-sm font-bold', strong ? 'text-brand-primary' : 'text-text-primary')}>{value}</p>
    </div>
  );
}

function MarkerVaultCard({ labExams, series }: { labExams: HormoneLabExam[]; series: MarkerSeries }) {
  const alerts = buildMarkerAlerts(series);
  const latestMarkers = MARKERS.map((marker) => ({
    ...marker,
    latest: series[marker.key].at(-1) ?? null,
  })).filter((marker) => marker.latest);

  return (
    <article className="rounded-card border border-[var(--color-border)] bg-surface p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-brand-primary">
            <TestTube2 size={15} />
            Cofre de marcadores
          </p>
          <h3 className="mt-2 font-syne text-xl font-bold text-text-primary">Exames em curva</h3>
          <p className="mt-1 text-sm leading-relaxed text-text-muted">
            Tendências normalizadas para hormônios, segurança sanguínea e perfil lipídico.
          </p>
        </div>
        <span className="rounded-full border border-white/10 px-3 py-1 text-[11px] text-text-muted">
          {labExams.length} exame{labExams.length === 1 ? '' : 's'}
        </span>
      </div>

      <div className="mt-5">
        <MarkerTrendChart series={series} />
      </div>

      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        {latestMarkers.length > 0 ? latestMarkers.slice(0, 6).map((marker) => (
          <div key={marker.key} className="flex items-center justify-between gap-3 rounded-input theme-subpanel px-3 py-2">
            <span className="inline-flex min-w-0 items-center gap-2 text-xs font-semibold text-text-primary">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: marker.color }} />
              <span className="truncate">{marker.label}</span>
            </span>
            <span className="font-syne text-sm font-bold text-text-primary">{formatNumber(marker.latest?.value)}</span>
          </div>
        )) : (
          <p className="rounded-input border border-dashed border-[var(--color-border)] bg-[var(--theme-subpanel-bg)] p-3 text-xs leading-relaxed text-text-muted sm:col-span-2">
            Registre exames com marcadores como testosterona, estradiol, hematócrito, HDL e LDL para começar a ver a curva de evolução.
          </p>
        )}
      </div>

      <div className="mt-4 space-y-2">
        {alerts.length > 0 ? alerts.map((alert) => (
          <div key={alert} className="flex items-start gap-2 rounded-input border border-brand-yellow/30 bg-brand-yellow/8 p-3 text-xs leading-relaxed text-brand-yellow">
            <AlertTriangle size={15} className="mt-0.5 flex-none" />
            <span>{alert}</span>
          </div>
        )) : (
          <div className="flex items-start gap-2 rounded-input border border-brand-primary/25 bg-brand-primary/5 p-3 text-xs leading-relaxed text-brand-primary">
            <CheckCircle2 size={15} className="mt-0.5 flex-none" />
            <span>Sem alerta automático nos marcadores disponíveis. Continue comparando tendências com o profissional responsável.</span>
          </div>
        )}
      </div>
    </article>
  );
}

function BiofeedbackCard({ latest }: { latest: HormoneCheckin | null }) {
  const symptomFlags = latest?.symptoms ?? [];
  const meters = [
    { label: 'Libido', value: latest?.libido ?? null, icon: HeartPulse },
    { label: 'Humor', value: latest?.mood ?? null, icon: Brain },
    { label: 'Sono', value: latest?.sleep_quality ?? null, icon: ShieldCheck },
    { label: 'Recuperação', value: latest?.recovery ?? null, icon: Sparkles },
  ];
  const symptomScore = symptomFlags.includes('edema') || symptomFlags.includes('acne') ? 2 : symptomFlags.length > 0 ? 3 : latest ? 5 : null;

  return (
    <article className="rounded-card border border-[var(--color-border)] bg-surface p-5 xl:col-span-2">
      <div className="grid gap-5 xl:grid-cols-[320px_minmax(0,1fr)]">
        <div>
          <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-brand-primary">
            <Brain size={15} />
            Diário de biofeedback
          </p>
          <h3 className="mt-2 font-syne text-xl font-bold text-text-primary">Sintomas, bem-estar e resposta corporal</h3>
          <p className="mt-1 text-sm leading-relaxed text-text-muted">
            Um check-in semanal ajuda a encontrar quedas bruscas de libido, humor, sono e recuperação antes que virem ruído no plano.
          </p>
          <div className="mt-4 rounded-input theme-subpanel p-3">
            <p className="text-[10px] font-semibold uppercase text-text-muted">Último check-in</p>
            <p className="mt-1 font-syne text-sm font-bold text-text-primary">
              {latest ? formatDate(latest.checkin_date) : 'Ainda não registrado'}
            </p>
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
          {meters.map((meter) => (
            <BioMeter key={meter.label} {...meter} />
          ))}
          <BioMeter label="Retenção/acne" value={symptomScore} icon={Droplets} />
        </div>
      </div>

      <div className="mt-5 rounded-input theme-subpanel p-3 text-xs leading-relaxed text-text-muted">
        {latest && ((latest.libido != null && latest.libido <= 2) || (latest.mood != null && latest.mood <= 2)) ? (
          <span className="text-brand-yellow">
            A Apex notou um sinal de atenção no biofeedback recente. Registre a tendência por alguns dias e converse com seu médico antes de qualquer ajuste.
          </span>
        ) : (
          <span>
            O diário não faz diagnóstico. Ele organiza sinais para facilitar a revisão com nutricionista, médico ou especialista responsável.
          </span>
        )}
      </div>
    </article>
  );
}

function BioMeter({ label, value, icon: Icon }: { label: string; value: number | null; icon: typeof Brain }) {
  const pct = value == null ? 0 : (value / 5) * 100;
  return (
    <div className="rounded-card theme-subpanel p-4">
      <div className="flex items-center justify-between gap-3">
        <Icon size={17} className="text-brand-primary" />
        <span className="font-syne text-sm font-bold text-text-primary">{value ?? '-'}/5</span>
      </div>
      <p className="mt-3 text-xs font-semibold text-text-primary">{label}</p>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full theme-progress-track">
        <div className="h-full rounded-full bg-brand-primary transition-[width] duration-500" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

function MarkerTrendChart({ series }: { series: MarkerSeries }) {
  const chartSeries = MARKERS
    .map((marker) => ({ ...marker, points: series[marker.key] }))
    .filter((marker) => marker.points.length > 1)
    .slice(0, 4);

  if (chartSeries.length === 0) {
    return (
      <div className="relative h-[190px] overflow-hidden rounded-card theme-subpanel-strong">
        <svg viewBox="0 0 420 190" className="h-full w-full">
          {[40, 80, 120, 160].map((y) => (
            <line key={y} x1="24" x2="396" y1={y} y2={y} stroke="var(--color-border)" strokeDasharray="7 8" />
          ))}
          <path d="M34 145 C 90 95, 130 130, 180 82 S 285 74, 382 42" fill="none" stroke="rgba(204,255,77,0.22)" strokeWidth="3" strokeDasharray="8 10" />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center px-8 text-center">
          <div>
            <FlaskConical size={28} className="mx-auto text-text-muted" />
            <p className="mt-3 font-syne text-sm font-bold text-text-primary">Curva aguardando dados</p>
            <p className="mt-1 text-xs leading-relaxed text-text-muted">Registre mais exames para começar a ver tendências hormonais e metabólicas.</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-card theme-subpanel-strong p-3">
      <svg viewBox="0 0 420 190" className="h-[190px] w-full">
        {[42, 78, 114, 150].map((y) => (
          <line key={y} x1="24" x2="396" y1={y} y2={y} stroke="var(--color-border)" />
        ))}
        {chartSeries.map((marker) => (
          <path
            key={marker.key}
            d={pointsToPath(marker.points)}
            fill="none"
            stroke={marker.color}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="3"
          />
        ))}
        {chartSeries.map((marker) => marker.points.map((point, index) => {
          const { x, y } = pointPosition(marker.points, point, index);
          return <circle key={`${marker.key}-${point.date}-${index}`} cx={x} cy={y} r="3.5" fill={marker.color} />;
        }))}
      </svg>
      <div className="flex flex-wrap gap-2 px-1 pb-1">
        {chartSeries.map((marker) => (
          <span key={marker.key} className="inline-flex items-center gap-1.5 rounded-full border border-[var(--theme-border-soft)] px-2 py-1 text-[10px] font-semibold text-text-muted">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: marker.color }} />
            {marker.short}
          </span>
        ))}
      </div>
    </div>
  );
}

function buildMarkerSeries(labExams: HormoneLabExam[]): MarkerSeries {
  const chronological = [...labExams]
    .filter((exam) => exam.status !== 'scheduled')
    .sort((a, b) => a.exam_date.localeCompare(b.exam_date));

  return MARKERS.reduce((acc, marker) => {
    acc[marker.key] = chronological.flatMap((exam) => {
      const value = extractMarkerValue(exam.results, marker.aliases);
      return value == null ? [] : [{ date: exam.exam_date, value }];
    });
    return acc;
  }, {} as MarkerSeries);
}

function buildMarkerAlerts(series: MarkerSeries) {
  const alerts: string[] = [];
  const hematocrit = latestValue(series.hematocrit);
  const estradiol = latestValue(series.estradiol);
  const ldl = latestValue(series.ldl);

  if (hematocrit != null && hematocrit >= 52) {
    alerts.push('Hematócrito informado em faixa de atenção. Reforce o acompanhamento, hidratação e revisão médica, sem ajustar dose por conta própria.');
  }
  if (estradiol != null && estradiol >= 80) {
    alerts.push('Estradiol informado subiu bastante no último exame. Cruze com sintomas e converse com o profissional responsável.');
  }
  if (ldl != null && ldl >= 160) {
    alerts.push('LDL informado está elevado para acompanhamento de performance e saúde cardiovascular. Vale revisar perfil lipídico com seu médico.');
  }
  return alerts;
}

function extractMarkerValue(results: unknown, aliases: readonly string[]): number | null {
  const rows = resultRows(results);
  for (const row of rows) {
    const label = normalizeLabel(String(row.name ?? row.marker ?? row.label ?? row.exame ?? ''));
    if (!label) continue;
    const matches = aliases.some((alias) => label.includes(normalizeLabel(alias)));
    if (!matches) continue;
    const parsed = parseNumber(row.value ?? row.valor ?? row.result ?? row.resultado);
    if (parsed != null) return parsed;
  }
  return null;
}

function resultRows(value: unknown): Array<Record<string, unknown>> {
  if (Array.isArray(value)) return value.filter(isRecord);
  if (!isRecord(value)) return [];
  if (Array.isArray(value.results)) return value.results.filter(isRecord);
  if (Array.isArray(value.resultados)) return value.resultados.filter(isRecord);
  return Object.entries(value).map(([name, item]) => {
    if (isRecord(item)) return { name, ...item };
    return { name, value: item };
  });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value !== 'string') return null;
  const match = value.replace(',', '.').match(/-?\d+(?:\.\d+)?/);
  if (!match) return null;
  const parsed = Number(match[0]);
  return Number.isFinite(parsed) ? parsed : null;
}

function normalizeLabel(value: string) {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '');
}

function latestValue(points: MarkerPoint[]) {
  return points.at(-1)?.value ?? null;
}

function pointsToPath(points: MarkerPoint[]) {
  return points.map((point, index) => {
    const { x, y } = pointPosition(points, point, index);
    return `${index === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
  }).join(' ');
}

function pointPosition(points: MarkerPoint[], point: MarkerPoint, index: number) {
  const min = Math.min(...points.map((item) => item.value));
  const max = Math.max(...points.map((item) => item.value));
  const range = max - min || 1;
  const x = 34 + (index / Math.max(1, points.length - 1)) * 352;
  const y = 158 - ((point.value - min) / range) * 112;
  return { x, y };
}

function projectDose(therapy: HormoneTherapy) {
  const intervalDays = parseIntervalDays(therapy.frequency_label);
  const start = parseDate(therapy.started_on ?? therapy.created_at.slice(0, 10));
  if (!intervalDays || !start) return null;

  const today = startOfDay(new Date());
  let last = startOfDay(start);
  while (addDays(last, intervalDays).getTime() <= today.getTime()) {
    last = addDays(last, intervalDays);
  }
  const next = addDays(last, intervalDays);
  return {
    last: toDateString(last),
    next: toDateString(next),
    intervalDays,
  };
}

function parseIntervalDays(frequency: string | null): number | null {
  if (!frequency) return null;
  const raw = frequency.toLowerCase();
  const weeklyTimes = raw.match(/(\d+)\s*x.*semana/);
  if (weeklyTimes) return Math.max(1, Math.round(7 / Number(weeklyTimes[1])));
  const everyMatch = raw.match(/(?:a cada|cada|de)\s*(\d+)\s*(?:dia|dias|d)\b/) ?? raw.match(/(\d+)\s*\/\s*\d+/) ?? raw.match(/(\d+)\s*(?:dia|dias|d)\b/);
  if (everyMatch) return Math.max(1, Number(everyMatch[1]));
  if (/di[aá]ri|todo dia|todos os dias/.test(raw)) return 1;
  if (/seman/.test(raw)) return 7;
  if (/quinzen/.test(raw)) return 15;
  if (/mens/.test(raw)) return 30;
  return null;
}

function parseDate(value: string | null) {
  if (!value) return null;
  const date = new Date(`${value}T12:00:00`);
  return Number.isNaN(date.getTime()) ? null : date;
}

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function addDays(date: Date, days: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function toDateString(date: Date) {
  return date.toISOString().slice(0, 10);
}

function formatDate(value?: string | null) {
  if (!value) return 'Sem data';
  const date = new Date(`${value}T12:00:00`);
  if (Number.isNaN(date.getTime())) return 'Sem data';
  return new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short' }).format(date);
}

function formatNumber(value?: number | null) {
  if (value == null) return '-';
  return new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 }).format(value);
}
