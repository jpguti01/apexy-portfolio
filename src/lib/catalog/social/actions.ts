'use server';

import { revalidatePath } from 'next/cache';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';
import { createClient } from '@/lib/supabase/server';
import {
  CommentCreateSchema,
  CommentHideSchema,
  FollowToggleSchema,
  type CommentCreateInput,
  type CommentHideInput,
  type FollowToggleInput,
} from './schema';
import { checkCommentQuotaWithClient } from './quota';
import {
  earnTokensWithClient,
  checkCommentQuality,
  isDuplicateComment,
} from '@/lib/tokens';

/**
 * Catálogo Fase 2 — server actions for the social layer.
 *
 * Same shape and conventions as Fase 1's `src/lib/catalog/actions.ts`:
 *  - Each action exposes a `*WithClient(sb, profileId, raw)` flavor (testable,
 *    no auth/IO) plus a thin wrapper that resolves the Supabase client and the
 *    caller's `profile_id` from the session.
 *  - All inputs go through Zod (`schema.ts`) before any DB call.
 *  - Successful mutations call `revalidatePath` for the affected pages so the
 *    Next.js cache busts deterministically (no client-side `router.refresh()`
 *    crutch).
 *  - Errors are returned as discriminated unions (`{ ok: false, reason: ... }`)
 *    instead of thrown — keeps the public API stable for `useActionState`
 *    consumers and prevents Postgres internals from leaking to the UI.
 */

type DB = SupabaseClient<Database>;

/**
 * Resolve the current user's `profiles.id` from `auth.uid()`. Throws so the
 * top-level wrapper can map either failure to `{ ok: false, reason: 'unauthorized' }`
 * — we don't want pages to differentiate "not logged in" from "logged in but
 * pre-onboarding" to anonymous callers.
 */
async function getCurrentProfileId(sb: DB): Promise<string> {
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) throw new Error('unauthorized');
  const { data: profile } = await sb
    .from('profiles')
    .select('id')
    .eq('user_id', user.id)
    .maybeSingle();
  if (!profile) throw new Error('no_profile');
  return profile.id;
}

// ---------- createComment ----------

export interface CreateCommentResult {
  ok: true;
  comment_id: string;
  /** Quando o comment passou no quality gate e creditou token, payload pro toast. */
  tokenEarn?: { delta: number; reason_label: string };
}
export interface CreateCommentError {
  ok: false;
  reason:
    | 'unauthorized'
    | 'invalid_input'
    | 'quota_exceeded'
    | 'content_not_found'
    | 'parent_not_found'
    | 'parent_depth_exceeded'
    | 'unknown';
  reset_at?: string;
}

/**
 * Insert a comment after validating input + daily quota.
 *
 * Postgres errors are mapped via `error.message` regex because Supabase doesn't
 * surface custom CHECK / trigger codes consistently. We intentionally read the
 * message and not the bare code — the trigger raises with `'comment_depth_exceeded'`
 * in its message, and FK violations include the relation/column names. If the
 * mapping ever drifts, callers see `'unknown'` rather than wrong info.
 */
export async function createCommentWithClient(
  sb: DB,
  profileId: string,
  raw: unknown
): Promise<CreateCommentResult | CreateCommentError> {
  const parsed = CommentCreateSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, reason: 'invalid_input' };
  const input: CommentCreateInput = parsed.data;

  // Quota gate runs *before* the insert so a blocked FREE user never even
  // attempts a write — keeps Postgres logs clean and the rate-limit signal
  // honest.
  const quota = await checkCommentQuotaWithClient(sb, profileId);
  if (!quota.allowed) {
    return {
      ok: false,
      reason: 'quota_exceeded',
      reset_at: quota.resetAt.toISOString(),
    };
  }

  // Quality check é puro (sem DB) — pode rodar agora.
  const quality = checkCommentQuality(input.body);

  const { data, error } = await sb
    .from('content_comments')
    .insert({
      content_id: input.content_id,
      profile_id: profileId,
      parent_comment_id: input.parent_comment_id ?? null,
      body: input.body,
    })
    .select('id, content_id')
    .single();

  if (error || !data) {
    const msg = error?.message ?? '';
    if (/comment_depth_exceeded/i.test(msg)) {
      return { ok: false, reason: 'parent_depth_exceeded' };
    }
    if (/foreign key/i.test(msg) && /parent_comment_id/i.test(msg)) {
      return { ok: false, reason: 'parent_not_found' };
    }
    if (/foreign key/i.test(msg) && /content_id/i.test(msg)) {
      return { ok: false, reason: 'content_not_found' };
    }
    return { ok: false, reason: 'unknown' };
  }

  // Revalidate the content page so the new comment appears on the next render.
  // Slug lookup is cheap (PK on `id`) and lets us bust the precise route
  // instead of a broad `/catalogo` invalidation.
  const { data: content } = await sb
    .from('content_items')
    .select('slug')
    .eq('id', data.content_id)
    .maybeSingle();
  if (content?.slug) revalidatePath(`/catalogo/c/${content.slug}`);

  // Earn token de comment — best-effort. Roda DEPOIS do insert e exclui
  // o comment_id recém-criado da busca de duplicata (caso contrário a
  // linha nova seria sua própria "última" e bateria com ela mesma).
  // Qualquer falha aqui (RLS, feature flag off, mock incompleto em testes
  // unitários) não afeta o sucesso do comment.
  let tokenEarn: { delta: number; reason_label: string } | undefined;
  if (quality.ok) {
    try {
      const isDup = await isDuplicateComment(sb, profileId, input.body, data.id);
      if (!isDup) {
        const { data: patient } = await sb
          .from('patients')
          .select('id')
          .eq('profile_id', profileId)
          .maybeSingle();
        if (patient?.id) {
          const earnRes = await earnTokensWithClient(sb, patient.id, 'comment', {
            sourceKind: 'comment',
            sourceId: data.id,
          });
          if (earnRes.ok) {
            tokenEarn = { delta: earnRes.delta, reason_label: 'Comentário publicado' };
          }
        }
      }
    } catch (err) {
      console.warn('[social/createComment] earn comment token failed', err);
    }
  }

  return { ok: true, comment_id: data.id, tokenEarn };
}

export async function createComment(
  raw: unknown
): Promise<CreateCommentResult | CreateCommentError> {
  const sb = await createClient();
  let profileId: string;
  try {
    profileId = await getCurrentProfileId(sb);
  } catch {
    return { ok: false, reason: 'unauthorized' };
  }
  return createCommentWithClient(sb, profileId, raw);
}

// ---------- deleteComment ----------

export interface DeleteCommentResult {
  ok: true;
}
export interface DeleteCommentError {
  ok: false;
  reason: 'unauthorized' | 'not_owner' | 'comment_not_found' | 'unknown';
}

/**
 * Hard-delete a comment. Only the author can delete; the content's creator
 * uses `hideComment` instead (preserves the row + audit trail). Ownership
 * check happens *before* the DELETE so the caller never sees a partial-
 * success state where a sibling row was touched by RLS.
 */
export async function deleteCommentWithClient(
  sb: DB,
  profileId: string,
  comment_id: string
): Promise<DeleteCommentResult | DeleteCommentError> {
  const { data: comment } = await sb
    .from('content_comments')
    .select('id, profile_id, content_id')
    .eq('id', comment_id)
    .maybeSingle();
  if (!comment) return { ok: false, reason: 'comment_not_found' };
  if (comment.profile_id !== profileId) {
    return { ok: false, reason: 'not_owner' };
  }

  const { error } = await sb
    .from('content_comments')
    .delete()
    .eq('id', comment_id);
  if (error) return { ok: false, reason: 'unknown' };

  const { data: content } = await sb
    .from('content_items')
    .select('slug')
    .eq('id', comment.content_id)
    .maybeSingle();
  if (content?.slug) revalidatePath(`/catalogo/c/${content.slug}`);

  return { ok: true };
}

export async function deleteComment(
  comment_id: string
): Promise<DeleteCommentResult | DeleteCommentError> {
  const sb = await createClient();
  let profileId: string;
  try {
    profileId = await getCurrentProfileId(sb);
  } catch {
    return { ok: false, reason: 'unauthorized' };
  }
  return deleteCommentWithClient(sb, profileId, comment_id);
}

// ---------- hideComment ----------

export interface HideCommentResult {
  ok: true;
}
export interface HideCommentError {
  ok: false;
  reason:
    | 'unauthorized'
    | 'invalid_input'
    | 'not_creator'
    | 'comment_not_found'
    | 'unknown';
}

/**
 * Soft-hide: only the creator of the parent `content_items` row may hide a
 * reply. Idempotent — if `hidden_at` is already set we return ok without
 * a needless UPDATE (otherwise we'd bump `updated_at` and stir the cache for
 * no reason).
 */
export async function hideCommentWithClient(
  sb: DB,
  profileId: string,
  raw: unknown
): Promise<HideCommentResult | HideCommentError> {
  const parsed = CommentHideSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, reason: 'invalid_input' };
  const input: CommentHideInput = parsed.data;

  const { data: comment } = await sb
    .from('content_comments')
    .select('id, content_id, hidden_at')
    .eq('id', input.comment_id)
    .maybeSingle();
  if (!comment) return { ok: false, reason: 'comment_not_found' };

  const { data: content } = await sb
    .from('content_items')
    .select('creator_id, slug')
    .eq('id', comment.content_id)
    .maybeSingle();
  // If the parent content is gone we treat it as comment-not-found from the
  // caller's perspective: the comment is effectively orphaned and shouldn't
  // be moderable through this surface.
  if (!content) return { ok: false, reason: 'comment_not_found' };

  if (content.creator_id !== profileId) {
    return { ok: false, reason: 'not_creator' };
  }

  if (!comment.hidden_at) {
    const { error } = await sb
      .from('content_comments')
      .update({ hidden_at: new Date().toISOString() })
      .eq('id', input.comment_id);
    if (error) return { ok: false, reason: 'unknown' };
  }

  if (content.slug) revalidatePath(`/catalogo/c/${content.slug}`);

  return { ok: true };
}

export async function hideComment(
  raw: unknown
): Promise<HideCommentResult | HideCommentError> {
  const sb = await createClient();
  let profileId: string;
  try {
    profileId = await getCurrentProfileId(sb);
  } catch {
    return { ok: false, reason: 'unauthorized' };
  }
  return hideCommentWithClient(sb, profileId, raw);
}

// ---------- toggleFollow ----------

export interface ToggleFollowResult {
  ok: true;
  now_following: boolean;
}
export interface ToggleFollowError {
  ok: false;
  reason: 'unauthorized' | 'invalid_input' | 'self_follow' | 'unknown';
}

/**
 * Idempotent follow toggle. We read first instead of attempting an INSERT and
 * catching the unique-violation because:
 *   1. Postgres unique-violation messages from PostgREST are noisy and
 *      version-sensitive — relying on them is fragile.
 *   2. The pre-check is a single PK lookup (composite PK on
 *      `(follower_profile_id, followee_profile_id)`), so it's cheap.
 *   3. We need the prior state to return the correct `now_following` flag.
 */
export async function toggleFollowWithClient(
  sb: DB,
  follower_profile_id: string,
  raw: unknown
): Promise<ToggleFollowResult | ToggleFollowError> {
  const parsed = FollowToggleSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, reason: 'invalid_input' };
  const input: FollowToggleInput = parsed.data;

  if (input.target_profile_id === follower_profile_id) {
    return { ok: false, reason: 'self_follow' };
  }

  const { data: existing } = await sb
    .from('creator_follows')
    .select('follower_profile_id')
    .eq('follower_profile_id', follower_profile_id)
    .eq('followee_profile_id', input.target_profile_id)
    .maybeSingle();

  if (existing) {
    const { error } = await sb
      .from('creator_follows')
      .delete()
      .eq('follower_profile_id', follower_profile_id)
      .eq('followee_profile_id', input.target_profile_id);
    if (error) return { ok: false, reason: 'unknown' };

    const { data: target } = await sb
      .from('creator_profiles')
      .select('handle')
      .eq('profile_id', input.target_profile_id)
      .maybeSingle();
    if (target?.handle) revalidatePath(`/${target.handle}`);

    return { ok: true, now_following: false };
  }

  const { error } = await sb.from('creator_follows').insert({
    follower_profile_id,
    followee_profile_id: input.target_profile_id,
  });
  if (error) return { ok: false, reason: 'unknown' };

  const { data: target } = await sb
    .from('creator_profiles')
    .select('handle')
    .eq('profile_id', input.target_profile_id)
    .maybeSingle();
  if (target?.handle) revalidatePath(`/${target.handle}`);

  return { ok: true, now_following: true };
}

export async function toggleFollow(
  raw: unknown
): Promise<ToggleFollowResult | ToggleFollowError> {
  const sb = await createClient();
  let profileId: string;
  try {
    profileId = await getCurrentProfileId(sb);
  } catch {
    return { ok: false, reason: 'unauthorized' };
  }
  return toggleFollowWithClient(sb, profileId, raw);
}
