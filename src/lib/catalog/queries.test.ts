import { describe, it, expect } from 'vitest';
import {
  listPublishedByKind,
  getContentBySlug,
  searchContent,
  listSavedByUser,
} from './queries';

type QueryBuilder = {
  select: (...a: unknown[]) => QueryBuilder;
  eq: (...a: unknown[]) => QueryBuilder;
  lt: (...a: unknown[]) => QueryBuilder;
  in: (...a: unknown[]) => QueryBuilder;
  or: (...a: unknown[]) => QueryBuilder;
  order: (...a: unknown[]) => QueryBuilder;
  limit: (...a: unknown[]) => QueryBuilder;
  maybeSingle: () => Promise<{ data: unknown; error: unknown }>;
  then: <T>(res: (v: { data: unknown; error: unknown }) => T) => Promise<T>;
};

function makeTable(result: { data: unknown; error: unknown }): QueryBuilder {
  const qb: QueryBuilder = {
    select: () => qb,
    eq: () => qb,
    lt: () => qb,
    in: () => qb,
    or: () => qb,
    order: () => qb,
    limit: () => qb,
    maybeSingle: async () => result,
    then: (resolve) => Promise.resolve(resolve(result)),
  };
  return qb;
}

function supabaseWith(tables: Record<string, { data: unknown; error: unknown }>) {
  return {
    from: (t: string) => makeTable(tables[t] ?? { data: [], error: null }),
  } as never;
}

describe('queries: listPublishedByKind', () => {
  it('returns empty list + null cursor when no rows', async () => {
    const sb = supabaseWith({ content_items: { data: [], error: null } });
    const { items, nextCursor } = await listPublishedByKind(sb, { kind: 'recipe', limit: 10 });
    expect(items).toEqual([]);
    expect(nextCursor).toBeNull();
  });

  it('maps rows to ContentCardData and hydrates zero counts when no interactions', async () => {
    const row = {
      id: '11111111-1111-4111-8111-111111111111',
      slug: 'bowl-frango',
      kind: 'recipe' as const,
      title: 'Bowl de frango',
      cover_url: null,
      published_at: '2026-04-22T00:00:00Z',
      creator: [{ handle: 'joao', rank: 'iniciante' as const }],
      recipe: [{ kcal: 520, protein_g: 45, prep_min: 20, meal_type: 'almoco' as const }],
      workout: null,
    };
    const sb = supabaseWith({
      content_items: { data: [row], error: null },
      content_interactions: { data: [], error: null },
    });
    const { items } = await listPublishedByKind(sb, { kind: 'recipe', limit: 10 });
    expect(items).toHaveLength(1);
    expect(items[0].slug).toBe('bowl-frango');
    expect(items[0].creator).toEqual({ handle: 'joao', rank: 'iniciante' });
    expect(items[0].recipe?.meal_type).toBe('almoco');
    expect(items[0].counts).toEqual({ saves: 0, adds: 0 });
  });
});

describe('queries: getContentBySlug', () => {
  it('returns null when row absent', async () => {
    const sb = supabaseWith({ content_items: { data: null, error: null } });
    expect(await getContentBySlug(sb, 'nao-existe')).toBeNull();
  });

  it('flattens 1-item arrays for recipe/workout and sorts positioned arrays', async () => {
    const sb = supabaseWith({
      content_items: {
        data: {
          id: 'c1',
          slug: 'x',
          kind: 'recipe',
          title: 'X',
          creator: { handle: 'a', bio: '', rank: 'iniciante', xp: 0 },
          recipe: [{ kcal: 100 }],
          workout: null,
          ingredients: [
            { position: 2, food_name: 'b', amount: '1', taco_code: null },
            { position: 1, food_name: 'a', amount: '1', taco_code: null },
          ],
          steps: [{ position: 1, text: 'um' }],
          exercises: [],
          tags: [{ tag: { slug: 'almoco', label: 'Almoço' } }, { tag: null }],
        },
        error: null,
      },
    });
    const res = await getContentBySlug(sb, 'x');
    expect(res).not.toBeNull();
    expect(res!.ingredients.map((i) => i.position)).toEqual([1, 2]);
    expect(res!.tags).toEqual([{ slug: 'almoco', label: 'Almoço' }]);
  });
});

describe('queries: searchContent', () => {
  it('returns empty when no matches', async () => {
    const sb = supabaseWith({ content_items: { data: [], error: null } });
    const { items } = await searchContent(sb, { q: 'xyz', limit: 10 });
    expect(items).toEqual([]);
  });
});

describe('queries: listSavedByUser', () => {
  it('returns empty when user has no saves', async () => {
    const sb = supabaseWith({ content_interactions: { data: [], error: null } });
    const { items } = await listSavedByUser(sb, 'profile-1', { limit: 10 });
    expect(items).toEqual([]);
  });
});
