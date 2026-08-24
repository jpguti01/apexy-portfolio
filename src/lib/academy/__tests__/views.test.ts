import { describe, it, expect } from 'vitest';
import { upsertTutorialView } from '../views';

function makeFakeSupabase(initial: any | null) {
  let row = initial;
  const operations: { type: string; data: any }[] = [];
  const fake = {
    from: () => ({
      select: () => ({
        eq: () => ({
          eq: () => ({
            maybeSingle: () => Promise.resolve({ data: row, error: null }),
          }),
        }),
      }),
      update: (data: any) => ({
        eq: () => {
          operations.push({ type: 'update', data });
          row = { ...row, ...data };
          return Promise.resolve({ error: null });
        },
      }),
      insert: (data: any) => {
        operations.push({ type: 'insert', data });
        row = { id: 'new', ...data };
        return Promise.resolve({ error: null });
      },
    }),
  };
  return { fake, operations, getRow: () => row };
}

describe('upsertTutorialView', () => {
  it('inserts new row with completed_at null when pct < 80', async () => {
    const { fake, operations } = makeFakeSupabase(null);
    const result = await upsertTutorialView({
      supabase: fake as any,
      profileId: 'p1',
      tutorialId: 't1',
      pct: 50,
      source: 'client_progress',
    });
    expect(operations).toHaveLength(1);
    expect(operations[0].type).toBe('insert');
    expect(operations[0].data.max_pct_watched).toBe(50);
    expect(operations[0].data.completed_at).toBeNull();
    expect(result.isNewCompletion).toBe(false);
    expect(result.maxPctAfter).toBe(50);
  });

  it('inserts new row with completed_at set when pct >= 80', async () => {
    const { fake, operations } = makeFakeSupabase(null);
    const result = await upsertTutorialView({
      supabase: fake as any,
      profileId: 'p1',
      tutorialId: 't1',
      pct: 85,
      source: 'bunny_webhook',
    });
    expect(operations[0].data.completed_at).not.toBeNull();
    expect(result.isNewCompletion).toBe(true);
  });

  it('updates max_pct_watched only when new > existing (monotonic)', async () => {
    const { fake, operations } = makeFakeSupabase({
      id: 'v1',
      max_pct_watched: 70,
      completed_at: null,
    });
    await upsertTutorialView({
      supabase: fake as any,
      profileId: 'p1',
      tutorialId: 't1',
      pct: 50, // lower than existing
      source: 'client_progress',
    });
    expect(operations[0].type).toBe('update');
    expect(operations[0].data.max_pct_watched).toBeUndefined(); // not updated
  });

  it('sets completed_at first time crossing 80% threshold', async () => {
    const { fake, operations } = makeFakeSupabase({
      id: 'v1',
      max_pct_watched: 70,
      completed_at: null,
    });
    const result = await upsertTutorialView({
      supabase: fake as any,
      profileId: 'p1',
      tutorialId: 't1',
      pct: 85,
      source: 'bunny_webhook',
    });
    expect(operations[0].data.completed_at).toBeDefined();
    expect(operations[0].data.max_pct_watched).toBe(85);
    expect(result.isNewCompletion).toBe(true);
  });

  it('does not re-set completed_at on subsequent crossings (idempotent)', async () => {
    const { fake, operations } = makeFakeSupabase({
      id: 'v1',
      max_pct_watched: 90,
      completed_at: '2026-05-01T00:00:00Z',
    });
    await upsertTutorialView({
      supabase: fake as any,
      profileId: 'p1',
      tutorialId: 't1',
      pct: 95,
      source: 'bunny_webhook',
    });
    expect(operations[0].data.completed_at).toBeUndefined(); // not re-set
    expect(operations[0].data.max_pct_watched).toBe(95);
  });

  it('clamps pct to [0, 100]', async () => {
    const { fake, operations } = makeFakeSupabase(null);
    await upsertTutorialView({
      supabase: fake as any,
      profileId: 'p1',
      tutorialId: 't1',
      pct: 150,
      source: 'client_progress',
    });
    expect(operations[0].data.max_pct_watched).toBe(100);
  });
});
