// src/lib/tokens/anti-fraud.ts

export type QualityResult = { ok: true } | { ok: false; reason: string };

const EMOJI_ONLY_REGEX = /^[\p{Emoji}\s]+$/u;

export function checkCommentQuality(body: string): QualityResult {
  const trimmed = body.trim();
  if (trimmed.length < 10) return { ok: false, reason: 'too_short' };
  if (EMOJI_ONLY_REGEX.test(trimmed)) return { ok: false, reason: 'emoji_only' };
  return { ok: true };
}

export interface RecipeQualityInput {
  title: string;
  cover_url: string | null;
  ingredients: Array<{ food_name: string; amount: string }>;
  steps: Array<{ text: string }>;
}

export function checkRecipePublicationQuality(input: RecipeQualityInput): QualityResult {
  if (input.title.trim().length < 5) return { ok: false, reason: 'title_too_short' };
  if (!input.cover_url) return { ok: false, reason: 'no_cover' };
  if (input.ingredients.length < 3) return { ok: false, reason: 'too_few_ingredients' };
  if (input.steps.length === 0) return { ok: false, reason: 'no_instructions' };
  return { ok: true };
}

export interface WorkoutQualityInput {
  title: string;
  cover_url: string | null;
  // reps pode chegar como string (ex.: "10-12") do schema de catálogo,
  // ou como número nos testes legados — aceitamos os dois e checamos truthiness.
  exercises: Array<{
    name: string;
    sets: number | null;
    reps: number | string | null;
  }>;
}

export function checkWorkoutPublicationQuality(input: WorkoutQualityInput): QualityResult {
  if (input.title.trim().length < 5) return { ok: false, reason: 'title_too_short' };
  if (!input.cover_url) return { ok: false, reason: 'no_cover' };
  if (input.exercises.length < 3) return { ok: false, reason: 'too_few_exercises' };
  if (input.exercises.some((e) => !e.sets || !e.reps)) {
    return { ok: false, reason: 'missing_sets_or_reps' };
  }
  return { ok: true };
}

// Anti-dedup de comentários — precisa de DB
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';

export async function isDuplicateComment(
  sb: SupabaseClient<Database>,
  profileId: string,
  body: string,
  /**
   * Quando definido, exclui esse comment_id da busca pelo "último".
   * Útil quando a checagem roda DEPOIS do insert do novo comment —
   * a linha recém-inserida sempre seria a "última" e bateria com
   * ela mesma. Excluindo o id, comparamos contra o anterior.
   */
  excludeCommentId?: string
): Promise<boolean> {
  const trimmed = body.trim().toLowerCase();
  let query = sb
    .from('content_comments')
    .select('body')
    .eq('profile_id', profileId);
  if (excludeCommentId) {
    query = query.neq('id', excludeCommentId);
  }
  const { data } = await query
    .order('created_at', { ascending: false })
    .limit(1);
  if (!data?.length) return false;
  return String(data[0].body ?? '').trim().toLowerCase() === trimmed;
}

// Anti-fraude de saves — conta apenas saves "limpos"
// Saves são modelados como linhas em `content_interactions` com kind='save'.
export async function getCleanSaveCount(
  sb: SupabaseClient<Database>,
  publicationId: string
): Promise<number> {
  // 1. saves de users com >= 14 dias no app
  // 2. exclui saves recíprocos (autor X de pub salvou de Y -> save de Y -> X não conta no mês)
  const { data: pub } = await sb
    .from('content_items')
    .select('creator_id')
    .eq('id', publicationId)
    .maybeSingle();
  if (!pub?.creator_id) return 0;
  const creatorId = pub.creator_id;

  const cutoff = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString();
  const monthAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();

  // Get all saves (kind='save') with saver profile created_at
  const { data: saves } = await sb
    .from('content_interactions')
    .select('user_id, created_at, profiles!inner(created_at)')
    .eq('content_id', publicationId)
    .eq('kind', 'save');

  if (!saves?.length) return 0;

  let count = 0;
  for (const save of saves) {
    const saverProfile = save.profiles;
    if (!saverProfile?.created_at) continue;
    if (saverProfile.created_at > cutoff) continue; // < 14 dias

    // recíproco: autor da pub salvou conteúdo do saver no último mês?
    const { data: reciprocal } = await sb
      .from('content_interactions')
      .select('id, content_items!inner(creator_id)')
      .eq('user_id', creatorId)
      .eq('kind', 'save')
      .gte('created_at', monthAgo)
      .eq('content_items.creator_id', save.user_id)
      .limit(1);
    if (reciprocal?.length) continue;

    count++;
  }
  return count;
}
