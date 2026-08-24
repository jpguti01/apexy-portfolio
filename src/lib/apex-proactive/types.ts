// src/lib/apex-proactive/types.ts
import type { Database } from '@/types/database';
import type { Tier } from '@/lib/tiers';

export type ApexEventRow = Database['public']['Tables']['apex_proactive_events']['Row'];
export type ApexEventInsert = Database['public']['Tables']['apex_proactive_events']['Insert'];
export type ApexActionRow = Database['public']['Tables']['apex_proactive_actions']['Row'];
export type ApexPrefsRow = Database['public']['Tables']['apex_delivery_preferences']['Row'];

export type Severity = 'info' | 'warning' | 'critical' | 'celebration';
export type Surface = 'banner' | 'card' | 'toast' | 'drawer_only';
export type Channel = 'inapp' | 'email' | 'whatsapp';

export type TriggerType =
  | 'morning_briefing'
  | 'missed_checkin_2d'
  | 'streak_breaking'
  | 'streak_milestone'
  | 'achievement_unlocked'
  | 'weekly_recap'
  | 'new_plan_generated'
  | 'bad_checkin_reaction'
  | 'subscription_renewal_due'
  | 'tier_promoted';

export interface TriggerContext {
  patientId: string;
  profileName: string;
  tier: Tier;
  payload: Record<string, unknown>;
}

export interface CreatedEvent {
  id: string;
  status: 'pending' | 'queued' | 'delivered' | 'skipped';
  reason?: string;
}

export { type Tier };
