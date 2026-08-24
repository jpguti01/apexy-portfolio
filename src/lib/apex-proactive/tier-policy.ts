// src/lib/apex-proactive/tier-policy.ts
import type { Tier, TriggerType, Channel } from './types';

type Matrix = Record<TriggerType, Record<Tier, Channel[]>>;

const MATRIX: Matrix = {
  morning_briefing: {
    free: ['inapp'],
    pro: ['inapp'],
    master: ['inapp', 'whatsapp'],
  },
  missed_checkin_2d: {
    free: ['inapp'],
    pro: ['inapp', 'whatsapp'],
    master: ['inapp', 'whatsapp'],
  },
  streak_breaking: {
    free: ['inapp'],
    pro: ['inapp', 'whatsapp'],
    master: ['inapp', 'whatsapp'],
  },
  streak_milestone: {
    free: ['inapp'],
    pro: ['inapp'],
    master: ['inapp', 'whatsapp'],
  },
  achievement_unlocked: {
    free: ['inapp'],
    pro: ['inapp'],
    master: ['inapp', 'whatsapp'],
  },
  weekly_recap: {
    free: ['inapp', 'email'],
    pro: ['inapp', 'email', 'whatsapp'],
    master: ['inapp', 'email', 'whatsapp'],
  },
  new_plan_generated: {
    free: ['inapp'],
    pro: ['inapp'],
    master: ['inapp', 'whatsapp'],
  },
  bad_checkin_reaction: {
    free: ['inapp'],
    pro: ['inapp', 'whatsapp'],
    master: ['inapp', 'whatsapp'],
  },
  subscription_renewal_due: {
    // Pacientes free não recebem (não têm assinatura)
    free: [],
    pro: ['inapp', 'email'],
    master: ['inapp', 'email', 'whatsapp'],
  },
  tier_promoted: {
    free: ['inapp'],
    pro: ['inapp'],
    master: ['inapp', 'whatsapp'],
  },
};

export function channelsFor(tier: Tier, trigger: TriggerType): Channel[] {
  return MATRIX[trigger][tier];
}

export function autonomousAllowed(tier: Tier): boolean {
  return tier === 'pro' || tier === 'master';
}

export function weeklyWhatsappCap(tier: Tier): number | null {
  if (tier === 'pro') return 3;
  if (tier === 'master') return 14; // 2 x 7
  return null;
}

export function dailyWhatsappCap(tier: Tier): number | null {
  if (tier === 'master') return 2;
  return null;
}
