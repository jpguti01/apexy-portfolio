import { NextRequest, NextResponse } from 'next/server';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';
import { createClient } from '@/lib/supabase/server';
import { isFeatureEnabled } from '@/lib/feature-flags';
import { hideCommentWithClient } from '@/lib/catalog/social/actions';

/**
 * Catálogo Fase 2 — hide-comment API.
 *
 * Soft-hide endpoint for the content creator. POST only — uses an
 * idempotent action so retrying with the same `comment_id` is safe.
 *
 * Status mapping mirrors `comments/route.ts`:
 *   - 401 unauthorized (anon caller)
 *   - 404 when the social flag is off (don't leak feature presence)
 *   - 403 not_creator (caller doesn't own the parent content)
 *   - 404 comment_not_found
 *   - 400 invalid_input
 *   - 500 unknown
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

// POST /api/catalog/comments/hide — hideComment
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

  const result = await hideCommentWithClient(sb, me.profile_id, body);
  if (!result.ok) {
    return NextResponse.json(
      { error: result.reason },
      { status: statusFromReason(result.reason) }
    );
  }
  return NextResponse.json({ ok: true }, { status: 200 });
}
