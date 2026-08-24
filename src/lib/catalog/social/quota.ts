import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';
import type { Tier } from '@/lib/tiers';
import { canAccess } from '@/lib/tiers';

/**
 * FREE tier daily comment cap.
 *
 * Mirrors `src/lib/catalog/quota.ts` (`checkAddToPlanQuota`) in shape and
 * conventions, but the bucket is *daily* (per UTC day) instead of monthly.
 * Why UTC: avoids timezone drift across regions and matches every other
 * cap/window in the codebase.
 */
export const FREE_DAILY_COMMENT_CAP = 10;

export interface CommentQuotaResult {
  allowed: boolean;
  remaining: number;
  used: number;
  resetAt: Date;
  tier: Tier;
}

interface DayBounds {
  startISO: string;
  resetISO: string;
  reset: Date;
}

function dayBoundsUTC(now = new Date()): DayBounds {
  const start = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 0, 0, 0)
  );
  const reset = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1, 0, 0, 0)
  );
  return { startISO: start.toISOString(), resetISO: reset.toISOString(), reset };
}

/**
 * Check whether a profile is allowed to post another comment in the current
 * UTC day window.
 *
 * Indexed by `profile_id` (NOT `patient_id`) because `content_comments.profile_id`
 * is the canonical author column — only profiles, not patients, write comments.
 *
 * Subscription tier lives on `patients.subscription_tier`. Profiles without a
 * `patients` row (doctors, admins) intentionally bypass the cap: those roles
 * are not in the FREE/PRO/MASTER monetisation funnel and we never want a
 * specialist or operator to be blocked from moderating/replying to UGC.
 * Treat them as if `catalog_unlimited_comment` were granted.
 */
export async function checkCommentQuotaWithClient(
  sb: SupabaseClient<Database>,
  profileId: string
): Promise<CommentQuotaResult> {
  const { data: patient } = await sb
    .from('patients')
    .select('subscription_tier')
    .eq('profile_id', profileId)
    .maybeSingle();

  const { startISO, resetISO, reset } = dayBoundsUTC();

  // No patients row → role is doctor/admin (or pre-onboarding). Bypass the cap;
  // see WHY note in the function-level comment above.
  if (!patient) {
    return {
      allowed: true,
      remaining: Infinity,
      used: 0,
      resetAt: reset,
      tier: 'free',
    };
  }

  const tier = (patient.subscription_tier as Tier) ?? 'free';

  // Single source of truth for the gate: never hard-code 'pro'/'master' here,
  // route through canAccess() so tier upgrades stay consistent across the app.
  if (canAccess(tier, 'catalog_unlimited_comment')) {
    return { allowed: true, remaining: Infinity, used: 0, resetAt: reset, tier };
  }

  const { count } = await sb
    .from('content_comments')
    .select('id', { count: 'exact', head: true })
    .eq('profile_id', profileId)
    .gte('created_at', startISO)
    .lt('created_at', resetISO);

  const used = count ?? 0;
  const remaining = Math.max(0, FREE_DAILY_COMMENT_CAP - used);
  return {
    allowed: used < FREE_DAILY_COMMENT_CAP,
    remaining,
    used,
    resetAt: reset,
    tier,
  };
}
