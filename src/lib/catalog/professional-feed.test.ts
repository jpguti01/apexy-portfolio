import { describe, it, expect, vi } from 'vitest';
import { listProfessionalCatalog } from './professional-feed';

type QueryBuilder = {
  select: (...a: unknown[]) => QueryBuilder;
  eq: (...a: unknown[]) => QueryBuilder;
  in: (...a: unknown[]) => QueryBuilder;
  or: (...a: unknown[]) => QueryBuilder;
  not: (...a: unknown[]) => QueryBuilder;
  order: (...a: unknown[]) => QueryBuilder;
  limit: (...a: unknown[]) => QueryBuilder;
  range: (...a: unknown[]) => QueryBuilder;
  then: <T>(res: (v: { data: unknown; error: unknown }) => T) => Promise<T>;
};

function makeTable(result: { data: unknown; error: unknown }): QueryBuilder {
  const qb: QueryBuilder = {
    select: () => qb,
    eq: () => qb,
    in: () => qb,
    or: () => qb,
    not: () => qb,
    order: () => qb,
    limit: () => qb,
    range: () => qb,
    then: (resolve) => Promise.resolve(resolve(result)),
  };
  return qb;
}

function supabaseWith(tables: Record<string, { data: unknown; error: unknown }>) {
  return {
    from: (t: string) => makeTable(tables[t] ?? { data: [], error: null }),
  } as never;
}

describe('listProfessionalCatalog', () => {
  it('faz UNION ordenado por published_at DESC (blog mais recente primeiro)', async () => {
    const sb = supabaseWith({
      content_items: {
        data: [
          {
            id: 'r1',
            kind: 'recipe',
            title: 'Receita',
            slug: 'receita',
            cover_url: '/r.jpg',
            published_at: '2026-05-05T10:00:00Z',
            creator_id: 'p-doc',
            profiles: {
              name: 'Dra. M',
              role: 'doctor',
              avatar_url: null,
            },
          },
        ],
        error: null,
      },
      doctor_blog_posts: {
        data: [
          {
            id: 'b1',
            slug: 'artigo',
            title: 'Artigo',
            excerpt: 'lorem',
            cover_url: '/b.jpg',
            published_at: '2026-05-06T10:00:00Z',
            doctor_id: 'd1',
            doctors: {
              profile_id: 'p-doc',
              public_slug: 'dra-m',
              profiles: {
                name: 'Dra. M',
              },
            },
          },
        ],
        error: null,
      },
      doctors: {
        data: [{ profile_id: 'p-doc', public_slug: 'dra-m' }],
        error: null,
      },
    });

    const result = await listProfessionalCatalog(sb, { limit: 10 });

    expect(result).toHaveLength(2);
    expect(result[0].kind).toBe('blog');
    expect(result[0].id).toBe('b1');
    expect(result[1].kind).toBe('recipe');
    expect(result[1].id).toBe('r1');
  });

  it('normaliza shape pro formato comum { kind, id, slug, title, cover, excerpt?, published_at, doctor }', async () => {
    const sb = supabaseWith({
      content_items: {
        data: [
          {
            id: 'r1',
            kind: 'recipe',
            title: 'T',
            slug: 's',
            cover_url: '/c.jpg',
            published_at: '2026-05-01T10:00:00Z',
            creator_id: 'p1',
            profiles: {
              name: 'Dr A',
              role: 'doctor',
              avatar_url: '/a.jpg',
            },
          },
        ],
        error: null,
      },
      doctor_blog_posts: { data: [], error: null },
      doctors: { data: [{ profile_id: 'p1', public_slug: null }], error: null },
    });

    const result = await listProfessionalCatalog(sb, { limit: 10 });
    expect(result).toHaveLength(1);
    const [item] = result;
    expect(item).toMatchObject({
      kind: 'recipe',
      id: 'r1',
      slug: 's',
      title: 'T',
      cover: '/c.jpg',
      published_at: '2026-05-01T10:00:00Z',
      doctor: {
        name: 'Dr A',
        public_slug: null,
        avatar_url: '/a.jpg',
      },
    });
  });

  it('normaliza blog post incluindo excerpt', async () => {
    const sb = supabaseWith({
      content_items: { data: [], error: null },
      doctor_blog_posts: {
        data: [
          {
            id: 'b1',
            slug: 'meu-artigo',
            title: 'Meu artigo',
            excerpt: 'resumo curto',
            cover_url: '/b.jpg',
            published_at: '2026-05-06T10:00:00Z',
            doctor_id: 'd1',
            doctors: {
              profile_id: 'p-doc',
              public_slug: 'dra-m',
              profiles: {
                name: 'Dra. M',
              },
            },
          },
        ],
        error: null,
      },
      doctors: { data: [], error: null },
    });

    const result = await listProfessionalCatalog(sb, { limit: 10 });
    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({
      kind: 'blog',
      id: 'b1',
      slug: 'meu-artigo',
      title: 'Meu artigo',
      excerpt: 'resumo curto',
      cover: '/b.jpg',
      published_at: '2026-05-06T10:00:00Z',
      doctor: {
        name: 'Dra. M',
        public_slug: 'dra-m',
        avatar_url: null,
      },
    });
  });

  it('retorna [] quando ambas queries vazias', async () => {
    const sb = supabaseWith({
      content_items: { data: [], error: null },
      doctor_blog_posts: { data: [], error: null },
      doctors: { data: [], error: null },
    });
    const result = await listProfessionalCatalog(sb, { limit: 10 });
    expect(result).toEqual([]);
  });

  it('popula public_slug do creator via lookup em doctors', async () => {
    // Spy em from() pra verificar a 2ª query em 'doctors' por profile_id
    const fromSpy = vi.fn((table: string) => {
      if (table === 'content_items') {
        return makeTable({
          data: [
            {
              id: 'r1',
              kind: 'recipe',
              title: 'T',
              slug: 's',
              cover_url: null,
              published_at: '2026-05-01T10:00:00Z',
              creator_id: 'p-doc-1',
              profiles: { name: 'Dr X', role: 'doctor', avatar_url: null },
            },
          ],
          error: null,
        });
      }
      if (table === 'doctor_blog_posts') {
        return makeTable({ data: [], error: null });
      }
      if (table === 'doctors') {
        return makeTable({
          data: [{ profile_id: 'p-doc-1', public_slug: 'dr-x-slug' }],
          error: null,
        });
      }
      return makeTable({ data: [], error: null });
    });
    const sb = { from: fromSpy } as never;

    const result = await listProfessionalCatalog(sb, { limit: 10 });
    expect(result).toHaveLength(1);
    expect(result[0].doctor.public_slug).toBe('dr-x-slug');
    // Confirma que houve query em 'doctors' pra hidratar public_slug
    expect(fromSpy).toHaveBeenCalledWith('doctors');
  });

  it('respeita opts.offset via .range()', async () => {
    // Spy em range() pra confirmar (offset, offset+limit-1)
    const rangeSpy = vi.fn();
    const customQb = (result: { data: unknown; error: unknown }): QueryBuilder => {
      const qb: QueryBuilder = {
        select: () => qb,
        eq: () => qb,
        in: () => qb,
        or: () => qb,
        not: () => qb,
        order: () => qb,
        limit: () => qb,
        range: (...args) => {
          rangeSpy(...args);
          return qb;
        },
        then: (resolve) => Promise.resolve(resolve(result)),
      };
      return qb;
    };
    const sb = {
      from: (t: string) => {
        if (t === 'doctors') return customQb({ data: [], error: null });
        return customQb({ data: [], error: null });
      },
    } as never;

    await listProfessionalCatalog(sb, { limit: 10, offset: 20 });
    // Espera-se que .range(20, 29) tenha sido chamado nas duas queries principais
    expect(rangeSpy).toHaveBeenCalledWith(20, 29);
  });
});
