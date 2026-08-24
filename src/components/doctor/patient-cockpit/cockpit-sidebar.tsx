'use client';

import Link from 'next/link';
import { ChevronDown, ChevronUp, MessageCircle, Phone, Calendar, FilePlus2, LayoutDashboard } from 'lucide-react';
import { AskApexButton } from "@/components/doctor/apex/ask-apex-button";
import { GenerateRascunhoButton } from "@/components/doctor/patient-cockpit/generate-rascunho-button";
import { useState } from 'react';
import { TierBadge } from '@/components/tiers/TierBadge';
import type { Tier } from '@/lib/tiers';

type NextAppt = { date: string; time: string; type: string } | null;

type ClinicalContext = {
  goal: string | null;
  dietaryRestrictionsArr: string[];
  allergiesText: string | null;
  patologias: string | null;
  medications: string | null;
  activityLevel: string | null;
  habitsPhysicalActivity: string | null;
  avgSleep30dHours: number | null;
  startDate: string | null;
  weeksActive: number | null;
  activePlanTitle: string | null;
};

type Props = {
  patientId: string;
  name: string;
  avatarUrl?: string | null;
  age: number | null;
  sex: string | null;
  heightCm: number | null;
  phone: string | null;
  tier: string;
  streakDays: number;
  score30dPct: number;
  score30dDelta: number;
  latestWeight: number | null;
  weightDelta7d: number | null;
  nextAppointment: NextAppt;
  context: ClinicalContext;
};

const TYPE_LABEL: Record<string, string> = {
  primeira_consulta: '1ª consulta',
  retorno: 'Retorno',
  reagendamento: 'Reagendamento',
};

function initialsOf(name: string): string {
  return name.split(' ').slice(0, 2).map((n) => n[0]).join('').toUpperCase() || '?';
}

function fmtNextAppt(a: NonNullable<NextAppt>): string {
  const dt = new Date(`${a.date}T12:00:00`);
  const label = dt.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: 'short' });
  return `${label} · ${a.time.slice(0, 5)}`;
}

function fmtSleep(h: number | null): string {
  if (h === null) return '—';
  const hh = Math.floor(h);
  const mm = Math.round((h - hh) * 60);
  return `${hh}h${mm.toString().padStart(2, '0')}`;
}

export function CockpitSidebar(props: Props) {
  const [collapsed, setCollapsed] = useState(false);
  const waLink = props.phone ? `https://wa.me/${props.phone.replace(/\D/g, '')}` : null;
  const restrictions = props.context.dietaryRestrictionsArr.length > 0
    ? props.context.dietaryRestrictionsArr.join(' · ')
    : (props.context.allergiesText ?? '—');
  const ativ = [props.context.activityLevel, props.context.habitsPhysicalActivity]
    .filter(Boolean).join(' · ') || '—';

  return (
    <aside data-design="2.0" className="lg:sticky lg:top-20 lg:self-start space-y-4">
      {/* Identidade */}
      <div className="bg-surface rounded-card border border-[var(--color-border)] p-4 md:p-5">
        <div className="flex items-start gap-3">
          {props.avatarUrl ? (

            <img
              src={props.avatarUrl}
              alt={props.name}
              width={56}
              height={56}
              className="w-14 h-14 rounded-full object-cover flex-shrink-0"
            />
          ) : (
            <div className="w-14 h-14 rounded-full bg-brand-primary flex items-center justify-center flex-shrink-0">
              <span className="text-base font-bold text-on-primary">{initialsOf(props.name)}</span>
            </div>
          )}
          <div className="min-w-0 flex-1">
            <h1 className="text-lg font-syne font-bold text-text-primary truncate" style={{ letterSpacing: '0' }}>
              {props.name}
            </h1>
            <div className="text-xs text-text-muted">
              {[
                props.age !== null ? `${props.age} anos` : null,
                props.sex,
                props.heightCm ? `${(props.heightCm / 100).toFixed(2).replace('.', ',')}m` : null,
              ].filter(Boolean).join(' · ')}
            </div>
            <div className="mt-1.5">
              <TierBadge tier={(props.tier ?? 'free') as Tier} size="sm" />
            </div>
          </div>
          <button
            onClick={() => setCollapsed((c) => !c)}
            className="lg:hidden text-text-muted hover:text-text-primary"
            aria-label="Expandir/recolher"
          >
            {collapsed ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
          </button>
        </div>

        {!collapsed && (
          <>
            <div className="grid grid-cols-2 gap-3 mt-4 pt-4 border-t border-[var(--color-hairline)]">
              <Stat label="Streak" value={`${props.streakDays}d`} delta={props.streakDays > 0 ? 'ativo' : null} />
              <Stat
                label="Adesão 30D"
                value={`${props.score30dPct}%`}
                delta={props.score30dDelta >= 0 ? `+${props.score30dDelta}pp` : `${props.score30dDelta}pp`}
              />
              <Stat
                label="Peso"
                value={props.latestWeight !== null ? `${props.latestWeight} kg` : '—'}
                delta={props.weightDelta7d !== null ? `${props.weightDelta7d > 0 ? '+' : ''}${props.weightDelta7d.toFixed(1)} kg` : null}
              />
              <Stat
                label="Próx."
                value={props.nextAppointment ? fmtNextAppt(props.nextAppointment) : '—'}
                delta={props.nextAppointment ? (TYPE_LABEL[props.nextAppointment.type] ?? null) : null}
              />
            </div>

            <div className="grid grid-cols-2 gap-2 mt-4">
              {waLink ? (
                <a
                  href={waLink}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 bg-brand-primary text-on-primary text-xs font-medium rounded-input px-3 py-2 active:scale-[0.98] transition-transform"
                >
                  <MessageCircle size={13} />Mensagem
                </a>
              ) : (
                <button
                  disabled
                  className="inline-flex items-center justify-center gap-1.5 bg-[var(--material-control)] text-text-muted text-xs font-medium rounded-input px-3 py-2 cursor-not-allowed"
                >
                  <MessageCircle size={13} />Mensagem
                </button>
              )}
              {props.phone ? (
                <a
                  href={`tel:${props.phone}`}
                  className="inline-flex items-center justify-center gap-1.5 bg-[var(--material-control)] border border-[var(--color-border)] text-text-primary text-xs font-medium rounded-input px-3 py-2 hover:bg-[var(--material-active)] transition-colors"
                >
                  <Phone size={13} />Ligar
                </a>
              ) : (
                <button
                  disabled
                  className="inline-flex items-center justify-center gap-1.5 bg-[var(--material-control)] text-text-muted text-xs font-medium rounded-input px-3 py-2 cursor-not-allowed"
                >
                  <Phone size={13} />Ligar
                </button>
              )}
            </div>
          </>
        )}
      </div>

      {/* Contexto Clínico */}
      {!collapsed && (
        <div className="bg-surface rounded-card border border-[var(--color-border)] p-4">
          <h3 className="text-[9px] font-semibold text-text-muted/70 uppercase tracking-widest mb-3">— Contexto clínico</h3>
          <dl className="space-y-2 text-xs">
            <Row label="Objetivo" value={props.context.goal ?? '—'} />
            <Row label="Restrições" value={restrictions} />
            <Row label="Patologias" value={props.context.patologias ?? '—'} />
            <Row label="Medicações" value={props.context.medications ?? '—'} />
            <Row label="Ativ. física" value={ativ} />
            <Row label="Sono médio" value={props.context.avgSleep30dHours !== null ? fmtSleep(props.context.avgSleep30dHours) : '—'} />
            <Row
              label="Início"
              value={props.context.startDate
                ? `${props.context.startDate.split('-').reverse().slice(0, 2).join('/')} · ${props.context.weeksActive ?? 0} sem ativo`
                : '—'}
            />
            <Row label="Plano atual" value={props.context.activePlanTitle ?? '—'} />
          </dl>
        </div>
      )}

      {/* Quick actions */}
      {!collapsed && (
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/prescricoes?patient=${props.patientId}`}
            className="inline-flex items-center gap-1.5 bg-brand-primary-soft-10 border border-brand-primary-soft-30 text-brand-primary text-xs font-medium rounded-input px-3 py-1.5"
          >
            <FilePlus2 size={12} />Nova prescrição
          </Link>
          <AskApexButton entityRef={{ type: 'patient', id: props.patientId }} variant="sm" />
          <GenerateRascunhoButton patientId={props.patientId} patientName={props.name} />
          <Link
            href="/agenda"
            className="inline-flex items-center gap-1.5 bg-[var(--material-control)] border border-[var(--color-border)] text-text-primary text-xs font-medium rounded-input px-3 py-1.5"
          >
            <Calendar size={12} />Agendar
          </Link>
          <Link
            href={`/cockpit/${props.patientId}`}
            className="inline-flex items-center gap-1.5 bg-brand-primary text-app-bg text-xs font-semibold rounded-input px-3 py-1.5 hover:opacity-90"
            title="Abrir cockpit /hoje do paciente em modo co-edit ao vivo"
          >
            <LayoutDashboard size={12} />Co-edit ao vivo
          </Link>
        </div>
      )}
    </aside>
  );
}

function Stat({ label, value, delta }: { label: string; value: string; delta: string | null }) {
  return (
    <div>
      <p className="text-[9px] uppercase tracking-widest text-text-muted/70">{label}</p>
      <p className="text-sm font-bold text-text-primary mt-0.5">{value}</p>
      {delta && <p className="text-[10px] text-text-muted">{delta}</p>}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-text-muted">{label}</dt>
      <dd className="text-text-primary text-right truncate max-w-[60%]">{value}</dd>
    </div>
  );
}
