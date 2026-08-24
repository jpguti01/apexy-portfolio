// src/lib/cockpit/checkpoints.ts
/**
 * Une appointments futuros + lab_exams agendados + patient_milestones em uma
 * lista ordenada por data ascendente, com badge de tipo derivada da source.
 */

export type AppointmentLite = {
  id: string;
  type: string;
  status: string;
  slot: { date: string; time: string } | null;
};

export type LabExamLite = {
  id: string;
  exam_type: string;
  exam_date: string;
  status: string;
};

export type MilestoneLite = {
  id: string;
  title: string;
  kind: string;
  due_date: string;
  completed_at: string | null;
};

export type CheckpointKind =
  | 'consulta_1a'
  | 'retorno'
  | 'reagendamento'
  | 'exame'
  | 'marco';

export type Checkpoint = {
  id: string;
  date: string;          // YYYY-MM-DD
  time: string | null;
  title: string;
  kind: CheckpointKind;
  source_table: 'appointments' | 'lab_exams' | 'patient_milestones';
};

const APPT_TYPE_LABELS: Record<string, { kind: CheckpointKind; title: string }> = {
  primeira_consulta: { kind: 'consulta_1a', title: '1ª Consulta' },
  retorno: { kind: 'retorno', title: 'Retorno' },
  reagendamento: { kind: 'reagendamento', title: 'Reagendamento' },
};

export function unionUpcoming(
  appointments: AppointmentLite[],
  labExams: LabExamLite[],
  milestones: MilestoneLite[],
  limit?: number,
): Checkpoint[] {
  const items: Checkpoint[] = [];

  for (const a of appointments) {
    if (!a.slot) continue;
    if (a.status === 'cancelled') continue;
    const meta = APPT_TYPE_LABELS[a.type] ?? { kind: 'retorno' as const, title: a.type };
    items.push({
      id: a.id,
      date: a.slot.date,
      time: a.slot.time,
      title: meta.title,
      kind: meta.kind,
      source_table: 'appointments',
    });
  }

  for (const e of labExams) {
    if (e.status !== 'scheduled') continue;
    items.push({
      id: e.id,
      date: e.exam_date,
      time: null,
      title: e.exam_type,
      kind: 'exame',
      source_table: 'lab_exams',
    });
  }

  for (const m of milestones) {
    if (m.completed_at) continue;
    items.push({
      id: m.id,
      date: m.due_date,
      time: null,
      title: m.title,
      kind: 'marco',
      source_table: 'patient_milestones',
    });
  }

  items.sort((x, y) => {
    const ax = x.date + (x.time ?? '');
    const ay = y.date + (y.time ?? '');
    return ax.localeCompare(ay);
  });

  return typeof limit === 'number' ? items.slice(0, limit) : items;
}
