import { describe, it, expect, vi } from 'vitest';

// Mock embeddings to avoid hitting OpenAI
vi.mock('../embeddings', () => ({
  generateTextEmbedding: vi.fn().mockResolvedValue(Array(1536).fill(0.5)),
}));

import { searchTutorials } from '../search';

function makeFakeSupabase(opts: {
  layer1Data?: any[];
  candidates?: any[];
}) {
  const { layer1Data = [], candidates = [] } = opts;
  let callCount = 0;
  const chain = (data: any[]): any => ({
    select: () => chain(data),
    not: () => chain(data),
    is: () => chain(data),
    in: () => chain(data),
    overlaps: () => chain(data),
    order: () => chain(data),
    limit: () => Promise.resolve({ data, error: null }),
  });
  return {
    from: () => {
      callCount++;
      if (callCount === 1) return chain(layer1Data);
      return chain(candidates);
    },
    rpc: () => Promise.resolve({ data: null, error: null }),
  };
}

describe('searchTutorials', () => {
  it('returns layer 1 hit when keywords overlap', async () => {
    const sb = makeFakeSupabase({
      layer1Data: [{
        id: 't1',
        slug: 'agenda-completa',
        title: 'Agenda completa',
        duration_sec: 300,
        bunny_thumbnail_url: 'https://example.com/thumb.jpg',
      }],
    });
    const result = await searchTutorials({
      supabase: sb as any,
      query: 'como criar slot',
      audience: 'doctor',
    });
    expect(result).toBeTruthy();
    expect(result!.found).toBe(true);
    if (result!.found) {
      expect(result!.tutorial_slug).toBe('agenda-completa');
      expect(result!.deep_link).toBe('/ajuda/v/agenda-completa');
    }
  });

  it('falls back to semantic when layer 1 misses + similarity above threshold', async () => {
    const matchingEmbedding = Array(1536).fill(0.5);
    const sb = makeFakeSupabase({
      layer1Data: [],
      candidates: [{
        id: 't1',
        slug: 'finance',
        title: 'Como cobrar',
        duration_sec: 180,
        bunny_thumbnail_url: null,
        embedding: matchingEmbedding,
      }],
    });
    const result = await searchTutorials({
      supabase: sb as any,
      query: 'enviando cobrança ao paciente',
      audience: 'doctor',
    });
    expect(result).toBeTruthy();
    expect(result!.found).toBe(true);
    if (result!.found) {
      expect(result!.tutorial_slug).toBe('finance');
    }
  });

  it('returns null when neither layer matches', async () => {
    const orthogonalEmbedding = Array(1536).fill(0).map((_, i) => (i % 2 === 0 ? 1 : 0));
    const queryEmbedding = Array(1536).fill(0).map((_, i) => (i % 2 === 0 ? 0 : 1));
    // Force the mock to return an orthogonal query embedding
    const { generateTextEmbedding } = await import('../embeddings');
    (generateTextEmbedding as any).mockResolvedValueOnce(queryEmbedding);

    const sb = makeFakeSupabase({
      layer1Data: [],
      candidates: [{
        id: 't1',
        slug: 'unrelated',
        title: 'Algo diferente',
        duration_sec: 60,
        bunny_thumbnail_url: null,
        embedding: orthogonalEmbedding,
      }],
    });
    const result = await searchTutorials({
      supabase: sb as any,
      query: 'pergunta abstrata',
      audience: 'doctor',
    });
    expect(result).toBeNull();
  });
});
