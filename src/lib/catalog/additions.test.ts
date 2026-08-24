import { describe, it, expect } from 'vitest';
import { getTodayAdditions } from './additions';
import type { SupabaseClient } from '@supabase/supabase-js';

interface RawRow {
  id: string;
  content_id: string;
  content_items: { kind: string; title: string; creator_profiles: { handle: string } | null };
}

function mockSupabase(rows: RawRow[]) {
  return {
    from: () => ({
      select: () => ({
        eq: () => ({
          gte: () => ({
            lt: () => ({
              order: () => Promise.resolve({ data: rows, error: null }),
            }),
          }),
        }),
      }),
    }),
  } as unknown as SupabaseClient;
}

describe('getTodayAdditions', () => {
  it('retorna array vazio quando sem adições', async () => {
    const res = await getTodayAdditions(mockSupabase([]), 'patient-123');
    expect(res).toEqual([]);
  });

  it('mapeia linhas para { contentId, kind, title, creatorHandle }', async () => {
    const rows: RawRow[] = [
      {
        id: 'add-1',
        content_id: 'c-1',
        content_items: {
          kind: 'recipe',
          title: 'Panqueca',
          creator_profiles: { handle: 'nutri_mari' },
        },
      },
    ];
    const res = await getTodayAdditions(mockSupabase(rows), 'patient-123');
    expect(res[0]).toMatchObject({
      contentId: 'c-1',
      kind: 'recipe',
      title: 'Panqueca',
      creatorHandle: 'nutri_mari',
    });
  });
});
