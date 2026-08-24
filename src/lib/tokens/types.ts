// src/lib/tokens/types.ts

export type TokenActionKey =
  | 'welcome_bonus'
  | 'checkin' | 'comment' | 'meal_done'
  | 'publish_recipe' | 'publish_workout'
  | 'share_conquest_clicked' | 'share_publication_clicked'
  | 'publication_saves_10x'
  | 'tutorial_watched'
  | 'tutorial_quiz_passed';

export type TokenSpendFeature = 'nutri_msg' | 'photo_meal' | 'plan_regen';

export type TokenReason =
  | TokenActionKey
  | 'spend_nutri_msg' | 'spend_plan_regen' | 'spend_photo_meal'
  | 'monthly_cap_blocked'
  | 'admin_grant' | 'admin_revoke';

export type MilestoneCode =
  | 'four_weeks_publishing'
  | 'pub_100_saves'
  | 'three_active_referrals'
  | 'one_pro_referral';

export type RewardKind = 'pro_days' | 'marketplace_coupon';

export type ShareSurface = 'achievement' | 'publication' | 'profile';

export interface EarnResult {
  ok: boolean;
  delta: number;
  balance_after?: number;
  reason?: 'quality_gate' | 'cap_exceeded' | 'monthly_cap' | 'feature_disabled' | 'unknown_action';
}

export interface SpendResult {
  ok: boolean;
  cost: number;
  balance_after?: number;
  reason?: 'insufficient' | 'feature_disabled' | 'unknown_feature';
}

export interface ActionConfig {
  delta: number;
  daily_cap?: number;
  weekly_cap?: number;
  per_entity_cap?: number;
  weekly_cap_per_entity?: number;
  no_cap?: boolean;
  lifetime_cap?: number;
  surface: 'daily' | 'production' | 'distribution' | 'quality' | 'system';
}

export interface MilestoneConfig {
  reward_kind: RewardKind;
  reward_value: number;
  description: string;
  per_publication?: boolean;
  per_referral?: boolean;
  expires_in_days?: number;
}
