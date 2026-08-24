'use client';

import Link from 'next/link';
import { Dumbbell, Edit3, FileText } from 'lucide-react';
import { getAllowedPrescriptionTabs } from '@/lib/doctor/prescription-access';
import { PatientContraindicationsField } from '@/components/doctor/patient-contraindications-field';

const DAYS = [
  { key: 'seg', label: 'Seg' },
  { key: 'ter', label: 'Ter' },
  { key: 'qua', label: 'Qua' },
  { key: 'qui', label: 'Qui' },
  { key: 'sex', label: 'Sex' },
  { key: 'sab', label: 'Sáb' },
  { key: 'dom', label: 'Dom' },
] as const;

type WorkoutPlan = {
  id: string;
  title: string;
  description: string | null;
  day_of_week: string | null;
  created_at: string | null;
  created_by: string | null;
  exercise_count: number;
};

type WorkoutCompletion = {
  id: string;
  plan_id: string | null;
  date: string | null;
  duration_min: number | null;
  completed_at: string | null;
  title: string | null;
};

type WorkoutData = {
  plans: WorkoutPlan[];
  completions: WorkoutCompletion[];
};

type Props = {
  patientId: string;
  doctorId: string;
  doctorSpecialty: string | null;
  workoutData: WorkoutData | null;
  contraindications?: string[];
};

function adherence(plans: WorkoutPlan[], completions: WorkoutCompletion[]): number | null {
  // dias/sem = qtd. de planos com day_of_week distintos atribuídos
  const distinctDays = new Set(
    plans.filter((p) => p.day_of_week).map((p) => p.day_of_week as string),
  );
  const daysPerWeek = distinctDays.size;
  if (daysPerWeek === 0) return null;
  const expected = (daysPerWeek * 30) / 7;
  if (expected === 0) return null;
  return Math.min(100, Math.round((completions.length / expected) * 100));
}

function formatDateBr(dateStr: string | null): string {
  if (!dateStr) return '—';
  const [, mm, dd] = dateStr.split('-');
  return mm && dd ? `${dd}/${mm}` : dateStr;
}

export function TreinoSection({ patientId, doctorId, doctorSpecialty, workoutData, contraindications }: Props) {
  void doctorId; // reservado pra Tasks 20+
  const canEdit = getAllowedPrescriptionTabs(doctorSpecialty).includes('workout');

  if (!workoutData || (workoutData.plans.length === 0 && workoutData.completions.length === 0)) {
    return (
      <div data-design="2.0" className="space-y-4">
        <PatientContraindicationsField patientId={patientId} initial={contraindications ?? []} />
        <div className="bg-surface rounded-card border border-[var(--color-border)] p-8 text-center">
          <Dumbbell size={28} className="mx-auto text-text-muted/60 mb-3" />
          <p className="text-sm text-text-primary mb-1">Sem plano de treino ativo.</p>
          {canEdit ? (
            <Link
              href={`/prescricoes/${patientId}/treino`}
              className="inline-block mt-2 text-xs bg-brand-primary text-on-primary rounded-input px-3 py-1.5 font-medium"
            >
              Criar plano de treino
            </Link>
          ) : (
            <p className="text-xs text-text-muted mt-1">Aguardando o personal trainer criar o plano.</p>
          )}
        </div>
      </div>
    );
  }

  const { plans, completions } = workoutData;
  const adh = adherence(plans, completions);

  // Plano "principal" = mais recente (ou primeiro com day_of_week)
  const primaryPlan = plans[0] ?? null;

  // Mapeia plano por dia da semana
  const planByDay = new Map<string, WorkoutPlan>();
  plans.forEach((p) => {
    if (p.day_of_week && !planByDay.has(p.day_of_week)) {
      planByDay.set(p.day_of_week, p);
    }
  });

  const distinctDaysCount = planByDay.size;

  return (
    <div data-design="2.0" className="space-y-4">
      <PatientContraindicationsField patientId={patientId} initial={contraindications ?? []} />
      <div className="bg-surface rounded-card border border-[var(--color-border)] p-4 md:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-base font-syne font-bold text-text-primary truncate">
              {primaryPlan?.title ?? 'Plano de treino'}
            </h3>
            <p className="text-xs text-text-muted mt-1">
              {plans.length} {plans.length === 1 ? 'plano cadastrado' : 'planos cadastrados'}
              {distinctDaysCount > 0 ? ` · ${distinctDaysCount} dias/sem` : ''}
            </p>
            {!canEdit && (
              <p className="text-[10px] text-text-muted/70 mt-2 italic">
                Plano criado por outro profissional. Você não tem permissão para editar.
              </p>
            )}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {primaryPlan && (
              <a
                href={`/api/prescricoes/${primaryPlan.id}/pdf?type=workout`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 border border-[var(--color-border)] text-text-primary text-xs font-medium rounded-input px-3 py-1.5 hover:bg-[var(--material-card)] transition-colors"
                title="Baixar PDF branded do plano"
              >
                <FileText size={12} />
                Baixar PDF
              </a>
            )}
            {canEdit && (
              <Link
                href={`/prescricoes/${patientId}/treino`}
                className="inline-flex items-center gap-1.5 bg-brand-primary-soft-10 border border-brand-primary-soft-30 text-brand-primary text-xs font-medium rounded-input px-3 py-1.5"
              >
                <Edit3 size={12} />
                Editar plano
              </Link>
            )}
          </div>
        </div>

        {adh !== null && (
          <div className="mt-4 pt-4 border-t border-[var(--color-hairline)]">
            <p className="text-[9px] uppercase tracking-widest text-text-muted/70">Aderência (30d)</p>
            <div className="flex items-center gap-3 mt-1">
              <div className="flex-1 h-1.5 bg-[var(--material-control)] rounded-full overflow-hidden">
                <div className="h-full bg-brand-primary" style={{ width: `${adh}%` }} />
              </div>
              <span className="text-xs font-medium text-text-primary tabular-nums">{adh}%</span>
            </div>
            <p className="text-[10px] text-text-muted/60 mt-1">
              {completions.length} {completions.length === 1 ? 'sessão completada' : 'sessões completadas'} nos últimos 30 dias
            </p>
          </div>
        )}
      </div>

      <div className="bg-surface rounded-card border border-[var(--color-border)] p-4 md:p-5">
        <h4 className="text-[9px] uppercase tracking-widest text-text-muted/70 mb-3">— Estrutura da semana</h4>
        <div className="grid grid-cols-7 gap-2">
          {DAYS.map(({ key, label }) => {
            const plan = planByDay.get(key);
            const count = plan?.exercise_count ?? 0;
            const hasPlan = !!plan;
            return (
              <div
                key={key}
                className={`text-center py-3 rounded ${hasPlan ? 'bg-brand-primary-soft-15' : 'bg-[var(--material-control)]'}`}
                title={plan?.title ?? 'Sem plano'}
              >
                <p className="text-[10px] font-medium text-text-primary">{label}</p>
                <p className="text-[9px] text-text-muted mt-0.5">
                  {hasPlan ? `${count} exerc.` : 'Off'}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      <div className="bg-surface rounded-card border border-[var(--color-border)] p-4 md:p-5">
        <h4 className="text-[9px] uppercase tracking-widest text-text-muted/70 mb-3">— Últimas sessões</h4>
        {completions.length === 0 ? (
          <p className="text-xs text-text-muted italic">Nenhuma sessão completada nos últimos 30 dias.</p>
        ) : (
          <ul className="space-y-2">
            {completions.slice(0, 8).map((c) => (
              <li key={c.id} className="flex items-center justify-between text-xs py-1 gap-3">
                <span className="text-text-primary tabular-nums shrink-0">{formatDateBr(c.date)}</span>
                <span className="text-text-muted truncate flex-1 min-w-0">{c.title ?? '—'}</span>
                <span className="text-text-muted tabular-nums shrink-0">
                  {c.duration_min ? `${c.duration_min}min` : '—'}
                </span>
                <span className="text-brand-primary shrink-0">✓</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
