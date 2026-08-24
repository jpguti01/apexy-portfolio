import { NextRequest, NextResponse } from 'next/server';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';
import { createClient } from '@/lib/supabase/server';
import { isFeatureEnabled } from '@/lib/feature-flags';
import { toggleFollowWithClient } from '@/lib/catalog/social/actions';

/**
 * Catálogo Fase 2 — follows API.
 *
 * POST is a toggle — idempotent at the call-site level. Both insert and
 * delete branches return `{ now_following: boolean }` so the client can
 * reconcile UI state without a separate read.
 *
 * Status mapping:
 *   - 401 unauthorized (anon)
 *   - 404 flag off (hide feature presence)
 *   - 400 invalid_input / self_follow
 *   - 500 unknown (DB write failed)
 */

type DB = SupabaseClient<Database>;

function statusFromReason(reason: string): number {
  switch (reason) {
    case 'unauthorized':
      return 401;
    case 'not_owner':
    case 'not_creator':
      return 403;
    case 'comment_not_found':
    case 'parent_not_found':
    case 'content_not_found':
      return 404;
    case 'invalid_input':
    case 'parent_depth_exceeded':
    case 'self_follow':
      return 400;
    case 'quota_exceeded':
      return 402;
    default:
      return 500;
  }
}

async function getProfileIdOr401(
  sb: DB
): Promise<{ profile_id: string } | NextResponse> {
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }
  const { data: profile } = await sb
    .from('profiles')
    .select('id')
    .eq('user_id', user.id)
    .maybeSingle();
  if (!profile) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }
  return { profile_id: profile.id };
}

async function isFlagOnFor(sb: DB, profileId: string | null): Promise<boolean> {
  return isFeatureEnabled(sb, 'catalog_social_enabled', profileId);
}

// POST /api/catalog/follows — toggleFollow
export async function POST(req: NextRequest) {
  const sb = await createClient();
  const me = await getProfileIdOr401(sb);
  if (me instanceof NextResponse) return me;

  if (!(await isFlagOnFor(sb, me.profile_id))) {
    return NextResponse.json({ error: 'not_found' }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'invalid_input' }, { status: 400 });
  }

  const result = await toggleFollowWithClient(sb, me.profile_id, body);
  if (!result.ok) {
    return NextResponse.json(
      { error: result.reason },
      { status: statusFromReason(result.reason) }
    );
  }

  // Trigger achievement check AFTER persist — apenas em novo follow (não unfollow)
  if (result.now_following) {
    const { data: patient } = await sb
      .from('patients')
      .select('id')
      .eq('profile_id', me.profile_id)
      .maybeSingle();
    if (patient?.id) {
      try {
        const { checkAchievements } = await import('@/lib/achievements/check');
        await checkAchievements(sb, patient.id, ['discovery']);
      } catch (err) {
        console.error('[achievements] discovery trigger falhou', err);
      }
    }
  }

  return NextResponse.json(
    { now_following: result.now_following },
    { status: 200 }
  );
}
