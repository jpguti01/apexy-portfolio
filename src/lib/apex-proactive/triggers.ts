// src/lib/apex-proactive/triggers.ts
import type { TriggerType } from './types';

export interface TriggerDef {
  type: TriggerType;
  kind: 'cron' | 'event';
  schedule?: string;
  description: string;
}

export const TRIGGERS: Record<TriggerType, TriggerDef> = {
  morning_briefing: {
    type: 'morning_briefing',
    kind: 'cron',
    schedule: '0 * * * *',
    description: 'Briefing matinal 7-9h local',
  },
  missed_checkin_2d: {
    type: 'missed_checkin_2d',
    kind: 'cron',
    schedule: '0 12 * * *',
    description: '48h+ sem check-in',
  },
  streak_breaking: {
    type: 'streak_breaking',
    kind: 'cron',
    schedule: '0 * * * *',
    description: 'Streak em risco 20h local',
  },
  streak_milestone: {
    type: 'streak_milestone',
    kind: 'event',
    description: 'Marco 7/30/90 dias',
  },
  achievement_unlocked: {
    type: 'achievement_unlocked',
    kind: 'event',
    description: 'Conquista desbloqueada',
  },
  weekly_recap: {
    type: 'weekly_recap',
    kind: 'cron',
    schedule: '0 9 * * 0',
    description: 'Domingo 9h local (split por tz)',
  },
  new_plan_generated: {
    type: 'new_plan_generated',
    kind: 'event',
    description: 'Plano regenerado ou criado',
  },
  bad_checkin_reaction: {
    type: 'bad_checkin_reaction',
    kind: 'event',
    description: 'Check-in com mood<=2',
  },
  subscription_renewal_due: {
    type: 'subscription_renewal_due',
    kind: 'cron',
    schedule: '0 8 * * *',
    description: 'Assinatura expira em 3 dias ou menos',
  },
  tier_promoted: {
    type: 'tier_promoted',
    kind: 'event',
    description: 'Paciente cruzou fronteira de tier de achievements',
  },
};

export function isCronTrigger(t: TriggerType): boolean {
  return TRIGGERS[t].kind === 'cron';
}

export function isEventTrigger(t: TriggerType): boolean {
  return TRIGGERS[t].kind === 'event';
}
