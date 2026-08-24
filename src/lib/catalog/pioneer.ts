import 'server-only';

import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';
import { createAdminClient } from '@/lib/supabase/server';
import {
  FOUNDER_PIONEER_BADGE_ID,
  FOUNDER_PIONEER_CAP,
} from './pioneer-constants';

type DB = SupabaseClient<Database>;

export interface FounderPioneerStatus {
  badgeId: string;
  cap: number;
  awarded: number;
  remaining: number;
  claimed: boolean;
}

export interface FounderPioneerGrant {
  granted: boolean;
  alreadyHadBadge: boolean;
  remainingAfter: number;
}

function normalizeBadges(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((badge): badge is string => typeof badge === 'string')
    : [];
}

function privilegedClient(fallback: DB): DB {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return fallback;
  }
  return createAdminClient();
}

export async function getFounderPioneerStatus(
  supabase: DB,
  profileId?: string | null,
): Promise<FounderPioneerStatus> {
  const db = privilegedClient(supabase);
  let awarded = 0;
  let claimed = false;

  try {
    const { count } = await db
      .from('profiles')
      .select('id', { count: 'exact', head: true })
      .contains('public_badges', [FOUNDER_PIONEER_BADGE_ID]);
    awarded = count ?? 0;
  } catch (err) {
    console.warn('[catalog/pioneer] count failed', err);
  }

  if (profileId) {
    try {
      const { data } = await db
        .from('profiles')
        .select('public_badges')
        .eq('id', profileId)
        .maybeSingle();
      claimed = normalizeBadges(data?.public_badges).includes(FOUNDER_PIONEER_BADGE_ID);
    } catch (err) {
      console.warn('[catalog/pioneer] profile badge lookup failed', err);
    }
  }

  return {
    badgeId: FOUNDER_PIONEER_BADGE_ID,
    cap: FOUNDER_PIONEER_CAP,
    awarded,
    remaining: Math.max(0, FOUNDER_PIONEER_CAP - awarded),
    claimed,
  };
}

export async function maybeGrantFounderPioneerBadge(
  supabase: DB,
  profileId: string,
): Promise<FounderPioneerGrant> {
  const db = privilegedClient(supabase);
  const status = await getFounderPioneerStatus(db, profileId);

  if (status.claimed) {
    return {
      granted: false,
      alreadyHadBadge: true,
      remainingAfter: status.remaining,
    };
  }

  if (status.remaining <= 0) {
    return {
      granted: false,
      alreadyHadBadge: false,
      remainingAfter: 0,
    };
  }

  const { data: profile, error } = await db
    .from('profiles')
    .select('public_badges')
    .eq('id', profileId)
    .maybeSingle();
  if (error) throw new Error(`pioneer_profile_lookup_failed: ${error.message}`);

  const current = normalizeBadges(profile?.public_badges);
  if (current.includes(FOUNDER_PIONEER_BADGE_ID)) {
    return {
      granted: false,
      alreadyHadBadge: true,
      remainingAfter: status.remaining,
    };
  }

  const { error: updateError } = await db
    .from('profiles')
    .update({
      public_badges: [...current, FOUNDER_PIONEER_BADGE_ID],
      public_badges_visible: true,
    })
    .eq('id', profileId);
  if (updateError) throw new Error(`pioneer_badge_update_failed: ${updateError.message}`);

  return {
    granted: true,
    alreadyHadBadge: false,
    remainingAfter: Math.max(0, status.remaining - 1),
  };
}
