import type { SupabaseClient } from '@supabase/supabase-js';

const COMPLETION_THRESHOLD_PCT = 80;

export type ViewSource = 'bunny_webhook' | 'client_progress' | 'storage_progress';

type UpsertViewArgs = {
  supabase: SupabaseClient;
  profileId: string;
  tutorialId: string;
  pct: number; // 0-100
  source: ViewSource;
  positionSec?: number; // resume cursor (Plyr)
};

export type UpsertViewResult = {
  isNewCompletion: boolean;
  maxPctAfter: number;
  lastPositionSec: number;
};

/**
 * Upserts a tutorial_views row with idempotent semantics:
 * - max_pct_watched grows monotonically (GREATEST(existing, new))
 * - completed_at is set ONLY the first time max_pct_watched crosses 80%
 * - last_watched_at always updates to now()
 * - last_position_sec is set if positionSec provided (overwrites — represents
 *   "last cursor", not monotonic)
 */
export async function upsertTutorialView({
  supabase,
  profileId,
  tutorialId,
  pct,
  source,
  positionSec,
}: UpsertViewArgs): Promise<UpsertViewResult> {
  type ExistingRow = {
    id: string;
    max_pct_watched: number;
    completed_at: string | null;
    last_position_sec: number | null;
  };
  const sb = supabase as unknown as {
    from: (table: string) => {
      select: (cols: string) => {
        eq: (col: string, val: unknown) => {
          eq: (col: string, val: unknown) => {
            maybeSingle: () => Promise<{ data: ExistingRow | null; error: unknown }>;
          };
        };
      };
      update: (data: Record<string, unknown>) => {
        eq: (col: string, val: unknown) => Promise<{ error: unknown }>;
      };
      insert: (data: Record<string, unknown>) => Promise<{ error: unknown }>;
    };
  };
  const clampedPct = Math.max(0, Math.min(100, Math.round(pct)));
  const clampedPosition = positionSec !== undefined ? Math.max(0, Math.floor(positionSec)) : null;
  const now = new Date().toISOString();

  const existing = await sb
    .from('tutorial_views')
    .select('id, max_pct_watched, completed_at, last_position_sec')
    .eq('user_profile_id', profileId)
    .eq('tutorial_id', tutorialId)
    .maybeSingle();

  const existingRow = existing.data;

  const existingMax = existingRow?.max_pct_watched ?? 0;
  const newMax = Math.max(existingMax, clampedPct);
  const wasComplete = !!existingRow?.completed_at;
  const isNewCompletion = !wasComplete && newMax >= COMPLETION_THRESHOLD_PCT;

  if (existingRow) {
    const update: Record<string, unknown> = {
      last_watched_at: now,
      source,
    };
    if (newMax > existingMax) update.max_pct_watched = newMax;
    if (isNewCompletion) update.completed_at = now;
    if (clampedPosition !== null) update.last_position_sec = clampedPosition;
    await sb.from('tutorial_views').update(update).eq('id', existingRow.id);
    return {
      isNewCompletion,
      maxPctAfter: newMax,
      lastPositionSec: clampedPosition ?? existingRow.last_position_sec ?? 0,
    };
  }

  await sb.from('tutorial_views').insert({
    user_profile_id: profileId,
    tutorial_id: tutorialId,
    max_pct_watched: newMax,
    completed_at: newMax >= COMPLETION_THRESHOLD_PCT ? now : null,
    last_watched_at: now,
    source,
    last_position_sec: clampedPosition ?? 0,
  });

  return {
    isNewCompletion,
    maxPctAfter: newMax,
    lastPositionSec: clampedPosition ?? 0,
  };
}

export async function getResumePosition(
  supabase: SupabaseClient,
  profileId: string,
  tutorialId: string
): Promise<{ pct: number; positionSec: number; completed: boolean } | null> {
  type Row = { max_pct_watched: number; completed_at: string | null; last_position_sec: number };
  const sb = supabase as unknown as {
    from: (t: string) => {
      select: (c: string) => {
        eq: (col: string, val: unknown) => {
          eq: (col: string, val: unknown) => {
            maybeSingle: () => Promise<{ data: Row | null }>;
          };
        };
      };
    };
  };
  const { data } = await sb
    .from('tutorial_views')
    .select('max_pct_watched, completed_at, last_position_sec')
    .eq('user_profile_id', profileId)
    .eq('tutorial_id', tutorialId)
    .maybeSingle();
  if (!data) return null;
  return {
    pct: data.max_pct_watched,
    positionSec: data.last_position_sec ?? 0,
    completed: !!data.completed_at,
  };
}
