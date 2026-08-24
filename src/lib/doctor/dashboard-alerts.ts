/**
 * Centraliza derivações de "atenção" e adesão semanal pro doctor dashboard.
 * Consumido pelo HeroGreeting (linha de inteligência) e pelo BriefingModal (lista detalhada).
 */

export type AttentionReason = 'no_checkin' | 'stale_checkin' | 'plan_expiring' | 'overdue_payment';

export type AttentionItem = {
  patientId: string;
  patientName: string;
  patientAvatarUrl: string | null;
  reason: AttentionReason;
  reasonLabel: string;
  detail: string;
  daysSinceCheckin?: number;
  validUntil?: string;
};

type DashboardProfile = { name: string; avatar_url?: string | null };

export type DashboardData = {
  myPatients: Array<{ id: string; goal: string | null; profiles: DashboardProfile | DashboardProfile[] | null }>;
  recentCheckins: Array<{ patient_id: string; date: string }>;
  plansExpiring: Array<{ patient_id: string; valid_until: string; patients?: unknown }>;
};

const STALE_DAYS = 5;
const WEEKLY_WINDOW_DAYS = 7;

function profileName(p: DashboardData['myPatients'][number]): string {
  const prof = Array.isArray(p.profiles) ? p.profiles[0] : p.profiles;
  return prof?.name ?? 'Paciente';
}

function profileAvatar(p: DashboardData['myPatients'][number]): string | null {
  const prof = Array.isArray(p.profiles) ? p.profiles[0] : p.profiles;
  return prof?.avatar_url ?? null;
}

function daysBetween(fromStr: string, toStr: string): number {
  const from = new Date(fromStr + 'T00:00:00').getTime();
  const to = new Date(toStr + 'T00:00:00').getTime();
  return Math.floor((to - from) / (1000 * 60 * 60 * 24));
}

const REASON_LABELS: Record<AttentionReason, string> = {
  no_checkin:      'Sem check-in',
  stale_checkin:   'Check-in atrasado',
  plan_expiring:   'Plano expirando',
  overdue_payment: 'Pagamento atrasado',
};

export function computeAttentionItems(data: DashboardData, todayStr: string): AttentionItem[] {
  const lastCheckinByPatient = new Map<string, string>();
  for (const c of data.recentCheckins) {
    const existing = lastCheckinByPatient.get(c.patient_id);
    if (!existing || c.date > existing) lastCheckinByPatient.set(c.patient_id, c.date);
  }
  const expiringPlanByPatient = new Map<string, string>();
  for (const p of data.plansExpiring) {
    expiringPlanByPatient.set(p.patient_id, p.valid_until);
  }

  const items: AttentionItem[] = [];
  for (const p of data.myPatients) {
    const last = lastCheckinByPatient.get(p.id);
    if (!last) {
      items.push({
        patientId: p.id, patientName: profileName(p), patientAvatarUrl: profileAvatar(p),
        reason: 'no_checkin', reasonLabel: REASON_LABELS.no_checkin,
        detail: 'Nunca fez check-in',
      });
      continue;
    }
    const daysSince = daysBetween(last, todayStr);
    if (daysSince > STALE_DAYS) {
      items.push({
        patientId: p.id, patientName: profileName(p), patientAvatarUrl: profileAvatar(p),
        reason: 'stale_checkin', reasonLabel: REASON_LABELS.stale_checkin,
        detail: `${daysSince} dias sem check-in`,
        daysSinceCheckin: daysSince,
      });
      continue;
    }
    const expiringDate = expiringPlanByPatient.get(p.id);
    if (expiringDate) {
      items.push({
        patientId: p.id, patientName: profileName(p), patientAvatarUrl: profileAvatar(p),
        reason: 'plan_expiring', reasonLabel: REASON_LABELS.plan_expiring,
        detail: `Plano vence em ${expiringDate.split('-').reverse().slice(0,2).join('/')}`,
        validUntil: expiringDate,
      });
    }
  }
  return items;
}

export function computeWeeklyAdherence(data: DashboardData, todayStr: string): number {
  if (data.myPatients.length === 0) return 0;
  const lastCheckinByPatient = new Map<string, string>();
  for (const c of data.recentCheckins) {
    const existing = lastCheckinByPatient.get(c.patient_id);
    if (!existing || c.date > existing) lastCheckinByPatient.set(c.patient_id, c.date);
  }
  const withRecent = data.myPatients.filter(p => {
    const last = lastCheckinByPatient.get(p.id);
    if (!last) return false;
    return daysBetween(last, todayStr) <= WEEKLY_WINDOW_DAYS;
  });
  return Math.round((withRecent.length / data.myPatients.length) * 100);
}
