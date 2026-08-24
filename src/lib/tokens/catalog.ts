// src/lib/tokens/catalog.ts
import type {
  TokenActionKey,
  TokenSpendFeature,
  MilestoneCode,
  ActionConfig,
  MilestoneConfig,
} from './types';

export const TOKEN_ACTIONS: Record<TokenActionKey, ActionConfig> = {
  checkin:                   { delta: 1, daily_cap: 1, surface: 'daily' },
  comment:                   { delta: 1, daily_cap: 3, surface: 'daily' },
  meal_done:                 { delta: 1, daily_cap: 2, surface: 'daily' },
  publish_recipe:            { delta: 5, weekly_cap: 2, surface: 'production' },
  publish_workout:           { delta: 5, weekly_cap: 2, surface: 'production' },
  share_conquest_clicked:    { delta: 3, per_entity_cap: 1, surface: 'distribution' },
  share_publication_clicked: { delta: 3, weekly_cap_per_entity: 2, surface: 'distribution' },
  publication_saves_10x:     { delta: 10, no_cap: true, surface: 'quality' },
  tutorial_watched:          { delta: 1, daily_cap: 3, per_entity_cap: 1, surface: 'daily' },
  tutorial_quiz_passed:      { delta: 2, daily_cap: 4, per_entity_cap: 1, surface: 'quality' },
  welcome_bonus:             { delta: 10, lifetime_cap: 1, surface: 'system' },
};

export const TOKEN_COSTS: Record<TokenSpendFeature, number> = {
  nutri_msg:    1,
  photo_meal:   3,
  plan_regen:   5,
};

export const MONTHLY_EARN_CAP = 200;

export const MILESTONES: Record<MilestoneCode, MilestoneConfig> = {
  four_weeks_publishing: {
    reward_kind: 'pro_days',  reward_value: 7,
    description: '4 semanas seguidas publicando ≥ 2× / semana',
  },
  pub_100_saves: {
    reward_kind: 'pro_days',  reward_value: 14,
    description: 'Uma publicação acumula 100 saves',
    per_publication: true,
  },
  three_active_referrals: {
    reward_kind: 'marketplace_coupon', reward_value: 30,
    description: '3 amigos indicados viraram ativos',
    expires_in_days: 60,
  },
  one_pro_referral: {
    reward_kind: 'pro_days', reward_value: 30,
    description: '1 amigo indicado virou Pro pagante',
    per_referral: true,
  },
};

export function getActionConfig(action: TokenActionKey): ActionConfig {
  return TOKEN_ACTIONS[action];
}

export function getMilestoneConfig(code: MilestoneCode): MilestoneConfig {
  return MILESTONES[code];
}

export function getSpendCost(feature: TokenSpendFeature): number {
  return TOKEN_COSTS[feature];
}
