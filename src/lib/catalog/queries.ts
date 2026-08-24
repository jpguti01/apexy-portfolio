import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';
import type { SearchParams } from './schema';
import type { ContentCardData, MealType, Difficulty, MuscleGroup } from './types';

type DB = SupabaseClient<Database>;

const CARD_SELECT = `
  id, slug, kind, title, cover_url,
  creator:creator_profiles!inner(handle, rank),
  recipe:content_recipe_details(kcal, protein_g, prep_min, meal_type),
  workout:content_workout_details(duration_min, difficulty, muscle_groups)
`;

export interface ListArgs {
  kind: 'recipe' | 'workout';
  tagSlug?: string;
  limit: number;
  cursor?: string;
}

export interface ListResult {
  items: ContentCardData[];
  nextCursor: string | null;
}

type CreatorRank = 'iniciante' | 'construtor' | 'autoridade' | 'apice';

interface RawCardRow {
  id: string;
  slug: string;
  kind: 'recipe' | 'workout';
  title: string;
  cover_url: string | null;
  published_at?: string | null;
  creator: { handle: string; rank: CreatorRank } | Array<{ handle: string; rank: CreatorRank }>;
  recipe: Array<{
    kcal: number | null;
    protein_g: number | null;
    prep_min: number | null;
    meal_type: MealType | null;
  }> | null;
  workout: Array<{
    duration_min: number;
    difficulty: Difficulty | null;
    muscle_groups: MuscleGroup[];
  }> | null;
}

function rowToCard(row: RawCardRow): ContentCardData {
  const creator = Array.isArray(row.creator) ? row.creator[0] : row.creator;
  const recipe = row.recipe?.[0];
  const workout = row.workout?.[0];
  return {
    id: row.id,
    slug: row.slug,
    kind: row.kind,
    title: row.title,
    cover_url: row.cover_url,
    creator: { handle: creator.handle, rank: creator.rank },
    recipe: recipe
      ? {
          kcal: recipe.kcal,
          protein_g: recipe.protein_g,
          prep_min: recipe.prep_min,
          meal_type: recipe.meal_type,
        }
      : undefined,
    workout: workout
      ? {
          duration_min: workout.duration_min,
          difficulty: workout.difficulty,
          muscle_groups: workout.muscle_groups ?? [],
        }
      : undefined,
    counts: { saves: 0, adds: 0 },
  };
}

async function hydrateCounts(sb: DB, items: ContentCardData[]): Promise<void> {
  if (!items.length) return;
  const ids = items.map((i) => i.id);
  const { data } = await sb
    .from('content_interactions')
    .select('content_id, kind')
    .in('content_id', ids)
    .in('kind', ['save', 'add_to_plan']);
  const map = new Map<string, { saves: number; adds: number }>();
  for (const id of ids) map.set(id, { saves: 0, adds: 0 });
  for (const row of data ?? []) {
    const e = map.get(row.content_id);
    if (!e) continue;
    if (row.kind === 'save') e.saves += 1;
    else if (row.kind === 'add_to_plan') e.adds += 1;
  }
  for (const item of items) {
    item.counts = map.get(item.id) ?? { saves: 0, adds: 0 };
  }
}

export async function listPublishedByKind(sb: DB, args: ListArgs): Promise<ListResult> {
  let q = sb
    .from('content_items')
    .select(CARD_SELECT)
    .eq('status', 'published')
    .eq('kind', args.kind)
    .order('published_at', { ascending: false })
    .limit(args.limit + 1);
  if (args.cursor) q = q.lt('published_at', args.cursor);

  const { data, error } = await q;
  if (error) throw error;
  const rows = (data ?? []) as unknown as RawCardRow[];
  const hasMore = rows.length > args.limit;
  const sliced = hasMore ? rows.slice(0, args.limit) : rows;
  let items = sliced.map(rowToCard);

  if (args.tagSlug && items.length) {
    const { data: tagged } = await sb
      .from('content_item_tags')
      .select('content_id, tag:content_tags!inner(slug)')
      .in(
        'content_id',
        items.map((i) => i.id)
      )
      .eq('tag.slug', args.tagSlug);
    const allow = new Set((tagged ?? []).map((t) => t.content_id));
    items = items.filter((i) => allow.has(i.id));
  }

  await hydrateCounts(sb, items);
  const nextCursor =
    hasMore && sliced.length ? (sliced[sliced.length - 1].published_at as string | null) : null;
  return { items, nextCursor };
}

export async function getContentBySlug(sb: DB, slug: string) {
  const { data, error } = await sb
    .from('content_items')
    .select(
      `
      *,
      creator:creator_profiles!inner(handle, bio, rank, xp),
      recipe:content_recipe_details(*),
      workout:content_workout_details(*),
      ingredients:content_recipe_ingredients(position, food_name, amount, taco_code),
      steps:content_recipe_steps(position, text),
      exercises:content_workout_exercises(position, name, sets, reps, rest_s, notes),
      tags:content_item_tags(tag:content_tags(slug, label))
    `
    )
    .eq('slug', slug)
    .eq('status', 'published')
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;

  const rawTags = (data.tags ?? []) as Array<{ tag: { slug: string; label: string } | null }>;
  const ingredients = ((data.ingredients ?? []) as Array<{
    position: number;
    food_name: string;
    amount: string;
    taco_code: string | null;
  }>).slice().sort((a, b) => a.position - b.position);
  const steps = ((data.steps ?? []) as Array<{ position: number; text: string }>)
    .slice()
    .sort((a, b) => a.position - b.position);
  const exercises = ((data.exercises ?? []) as Array<{
    position: number;
    name: string;
    sets: number | null;
    reps: string | null;
    rest_s: number | null;
    notes: string | null;
  }>)
    .slice()
    .sort((a, b) => a.position - b.position);

  return {
    ...data,
    recipe: Array.isArray(data.recipe) ? data.recipe[0] ?? null : data.recipe,
    workout: Array.isArray(data.workout) ? data.workout[0] ?? null : data.workout,
    ingredients,
    steps,
    exercises,
    tags: rawTags.map((t) => t.tag).filter((t): t is { slug: string; label: string } => !!t),
  };
}

export async function searchContent(sb: DB, params: SearchParams): Promise<ListResult> {
  const q = params.q?.trim();
  let query = sb
    .from('content_items')
    .select(CARD_SELECT)
    .eq('status', 'published')
    .order('trending_score', { ascending: false })
    .limit(params.limit + 1);

  if (params.kind) query = query.eq('kind', params.kind);
  if (q && q.length >= 2) {
    const escaped = q.replace(/[%,()]/g, '');
    const pattern = `%${escaped}%`;
    query = query.or(`title.ilike.${pattern},description.ilike.${pattern}`);
  }

  const { data, error } = await query;
  if (error) throw error;
  const rows = (data ?? []) as unknown as RawCardRow[];
  const hasMore = rows.length > params.limit;
  const items = (hasMore ? rows.slice(0, params.limit) : rows).map(rowToCard);
  await hydrateCounts(sb, items);
  return { items, nextCursor: null };
}

export async function listSavedByUser(
  sb: DB,
  userProfileId: string,
  args: { limit: number }
): Promise<ListResult> {
  const { data: saves, error: savesErr } = await sb
    .from('content_interactions')
    .select('content_id, created_at')
    .eq('user_id', userProfileId)
    .eq('kind', 'save')
    .order('created_at', { ascending: false })
    .limit(args.limit);
  if (savesErr) throw savesErr;

  const ids = (saves ?? []).map((s) => s.content_id);
  if (!ids.length) return { items: [], nextCursor: null };

  const { data, error } = await sb
    .from('content_items')
    .select(CARD_SELECT)
    .in('id', ids)
    .eq('status', 'published');
  if (error) throw error;

  const rows = (data ?? []) as unknown as RawCardRow[];
  const items = rows.map(rowToCard);
  const order = new Map(ids.map((id, i) => [id, i]));
  items.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
  await hydrateCounts(sb, items);
  return { items, nextCursor: null };
}
