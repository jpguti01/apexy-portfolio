import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';
import { createHash } from 'node:crypto';

export type FeatureFlagKey =
  | 'catalog_enabled'
  | 'catalog_social_enabled'
  | 'tokens_engagement_enabled'
  | 'apex_proactive'
  | 'exercises_3d_viewer_enabled'
  | 'exercises_media_enabled'
  | 'exercises_smart_builder_enabled'
  | 'whisper_v1_enabled'
  | 'vision_v1_enabled';

export function hashToBucket(profileId: string): number {
  const digest = createHash('sha1').update(profileId).digest();
  const n = digest.readUInt32BE(0);
  return n % 100;
}

export async function isFeatureEnabled(
  supabase: SupabaseClient<Database>,
  key: FeatureFlagKey,
  profileId?: string | null
): Promise<boolean> {
  const { data } = await supabase
    .from('feature_flags')
    .select('enabled_globally, rollout_pct, overrides_profile_ids')
    .eq('key', key)
    .maybeSingle();
  if (!data) return false;
  if (data.enabled_globally) return true;
  if (!profileId) return false;
  const overrides = (data.overrides_profile_ids ?? []) as string[];
  if (overrides.includes(profileId)) return true;
  const pct = data.rollout_pct ?? 0;
  if (pct <= 0) return false;
  if (pct >= 100) return true;
  return hashToBucket(profileId) < pct;
}
