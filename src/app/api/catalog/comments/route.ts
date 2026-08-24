import { NextRequest, NextResponse } from 'next/server';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';
import { createClient } from '@/lib/supabase/server';
import { isFeatureEnabled } from '@/lib/feature-flags';
import {
  createCommentWithClient,
  deleteCommentWithClient,
} from '@/lib/catalog/social/actions';
import { listCommentsByContent } from '@/lib/catalog/social/queries';

/**
 * Catálogo Fase 2 — comments API.
 *
 * Thin Route Handler wrappers around `createCommentWithClient` /
 * `deleteCommentWithClient`. Responsibilities here are limited to:
 *   1. Resolving the caller's `profiles.id` (or 401).
 *   2. Gating the surface behind the `catalog_social_enabled` flag — when
 *      the flag is off we return **404**, not 403, so the API doesn't leak
 *      that the feature exists. The flag is checked *after* auth so anon
 *      callers always see 401 (clearer client-side error UX, and avoids a
 *      timing oracle on flag rollout).
 *   3. Mapping the action's discriminated `{ ok: false, reason }` union to
 *      the HTTP status table documented in the Fase 2 plan.
 *
 * The single source of truth for status codes is `statusFromReason` —
 * shared with `comments/hide/route.ts` and `follows/route.ts`.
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

// GET /api/catalog/comments?content_id=<uuid>&before_created_at=<iso>&limit=<n>
// Lista paginada por cursor, usada pelo `<ContentCommentsThread />` no
// "Carregar mais antigos". Anônimos veem apenas comentários não-ocultos
// (a query já aplica o filtro server-side baseado no profile do viewer).
export async function GET(req: NextRequest) {
  const sb = await createClient();
  const {
    data: { user },
  } = await sb.auth.getUser();

  let viewerProfileId: string | null = null;
  if (user) {
    const { data: profile } = await sb
      .from('profiles')
      .select('id')
      .eq('user_id', user.id)
      .maybeSingle();
    viewerProfileId = profile?.id ?? null;
  }

  // Flag é avaliada com o viewer (override por profile_id ainda funciona);
  // anônimos só passam quando o flag é global.
  if (!(await isFlagOnFor(sb, viewerProfileId))) {
    return NextResponse.json({ error: 'not_found' }, { status: 404 });
  }

  const contentId = req.nextUrl.searchParams.get('content_id');
  const beforeCreatedAt = req.nextUrl.searchParams.get('before_created_at') ?? undefined;
  const limitRaw = req.nextUrl.searchParams.get('limit');
  if (!contentId) {
    return NextResponse.json({ error: 'invalid_input' }, { status: 400 });
  }
  // UUID v4-ish guard antes da query para falhar 400 cedo (a query iria
  // estourar com erro genérico do Postgres).
  if (!/^[0-9a-f-]{32,36}$/i.test(contentId)) {
    return NextResponse.json({ error: 'invalid_input' }, { status: 400 });
  }

  const limit = limitRaw ? Number.parseInt(limitRaw, 10) : undefined;

  try {
    const result = await listCommentsByContent(sb, {
      content_id: contentId,
      viewer_profile_id: viewerProfileId,
      limit: Number.isFinite(limit) ? limit : undefined,
      before_created_at: beforeCreatedAt,
    });
    return NextResponse.json(result, { status: 200 });
  } catch {
    return NextResponse.json({ error: 'unknown' }, { status: 500 });
  }
}

// POST /api/catalog/comments — createComment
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

  const result = await createCommentWithClient(sb, me.profile_id, body);
  if (!result.ok) {
    const payload: Record<string, unknown> = { error: result.reason };
    if (result.reason === 'quota_exceeded' && result.reset_at) {
      payload.reset_at = result.reset_at;
    }
    return NextResponse.json(payload, { status: statusFromReason(result.reason) });
  }

  // Trigger achievement check AFTER persist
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

  return NextResponse.json(
    {
      comment_id: result.comment_id,
      // `tokenEarn` é opcional — só vem quando passou no quality gate, não-dup
      // e a feature flag estava on no momento do earn.
      ...(result.tokenEarn ? { tokenEarn: result.tokenEarn } : {}),
    },
    { status: 201 }
  );
}

// DELETE /api/catalog/comments?id=<comment_id> — deleteComment
export async function DELETE(req: NextRequest) {
  const sb = await createClient();
  const me = await getProfileIdOr401(sb);
  if (me instanceof NextResponse) return me;

  if (!(await isFlagOnFor(sb, me.profile_id))) {
    return NextResponse.json({ error: 'not_found' }, { status: 404 });
  }

  const id = req.nextUrl.searchParams.get('id');
  if (!id) {
    return NextResponse.json({ error: 'invalid_input' }, { status: 400 });
  }

  const result = await deleteCommentWithClient(sb, me.profile_id, id);
  if (!result.ok) {
    return NextResponse.json(
      { error: result.reason },
      { status: statusFromReason(result.reason) }
    );
  }
  return NextResponse.json({ ok: true }, { status: 200 });
}
