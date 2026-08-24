import type { SupabaseClient } from '@supabase/supabase-js';
import type { Audience, SearchResult } from './types';
import { generateTextEmbedding } from './embeddings';

const SEMANTIC_THRESHOLD = 0.78;

type SearchArgs = {
  supabase: SupabaseClient;
  query: string;
  currentRoute?: string | null;
  audience: 'patient' | 'doctor';
};

type SearchInternalResult = SearchResult & { semanticSimilarity?: number };

/**
 * Searches tutorials in 2 layers:
 * 1. Keyword/route_match exact (fast, deterministic)
 * 2. Semantic via pgvector cosine similarity (handles synonyms)
 *
 * Returns SearchResult.found=true for a match, or null when nothing reasonable.
 * Caller (Apex tool wrapper) decides whether to log gap to apex_audit.
 */
export async function searchTutorials({
  supabase,
  query,
  currentRoute: _currentRoute,
  audience,
}: SearchArgs): Promise<SearchInternalResult | null> {
  const audienceFilter: Audience[] = [audience, 'both'];
  const sb = supabase as unknown as {
    from: (table: string) => {
      select: (cols: string) => {
        not: (col: string, op: string, val: unknown) => unknown;
      };
    };
    rpc: (name: string, args: Record<string, unknown>) => unknown;
  };

  // -------- Layer 1: keyword + route_match exact --------
  const queryWords = query.toLowerCase().split(/\s+/).filter((w) => w.length >= 3);
  if (queryWords.length > 0) {
    const layer1 = await (sb
      .from('tutorials')
      .select('id, slug, title, duration_sec, bunny_thumbnail_url') as unknown as {
        not: (col: string, op: string, val: unknown) => {
          is: (col: string, val: unknown) => {
            in: (col: string, vals: unknown[]) => {
              overlaps: (col: string, vals: unknown[]) => {
                order: (col: string, opts: { ascending: boolean }) => {
                  order: (col: string, opts: { ascending: boolean }) => {
                    limit: (n: number) => Promise<{ data: Array<{
                      id: string;
                      slug: string;
                      title: string;
                      duration_sec: number;
                      bunny_thumbnail_url: string | null;
                    }> | null; error: unknown }>;
                  };
                };
              };
            };
          };
        };
      })
      .not('published_at', 'is', null)
      .is('archived_at', null)
      .in('audience', audienceFilter)
      .overlaps('keywords', queryWords)
      .order('is_essential', { ascending: false })
      .order('published_at', { ascending: false })
      .limit(1);

    if (layer1.data && layer1.data.length > 0) {
      const t = layer1.data[0];
      return {
        found: true,
        kind: 'tutorial',
        tutorial_slug: t.slug,
        deep_link: `/ajuda/v/${t.slug}`,
        title: t.title,
        duration_sec: t.duration_sec,
        preview_thumbnail: t.bunny_thumbnail_url,
      };
    }
  }

  // -------- Layer 2: semantic search via pgvector --------
  let embedding: number[];
  try {
    embedding = await generateTextEmbedding(query);
  } catch {
    return null; // OpenAI unavailable — gracefully give up
  }

  // Fetch candidates client-side and compute cosine similarity locally.
  // This is acceptable for V1; can move to a Postgres RPC for >50 rows.
  const candidates = await (sb
    .from('tutorials')
    .select('id, slug, title, duration_sec, bunny_thumbnail_url, embedding') as unknown as {
      not: (col: string, op: string, val: unknown) => {
        is: (col: string, val: unknown) => {
          in: (col: string, vals: unknown[]) => {
            not: (col: string, op: string, val: unknown) => {
              limit: (n: number) => Promise<{ data: Array<{
                id: string;
                slug: string;
                title: string;
                duration_sec: number;
                bunny_thumbnail_url: string | null;
                embedding: number[] | null;
              }> | null; error: unknown }>;
            };
          };
        };
      };
    })
    .not('published_at', 'is', null)
    .is('archived_at', null)
    .in('audience', audienceFilter)
    .not('embedding', 'is', null)
    .limit(50);

  if (!candidates.data || candidates.data.length === 0) {
    return null;
  }

  let best: { row: typeof candidates.data[number]; sim: number } | null = null;
  for (const row of candidates.data) {
    const emb = row.embedding;
    if (!Array.isArray(emb)) continue;
    const sim = cosineSimilarity(embedding, emb);
    if (!best || sim > best.sim) best = { row, sim };
  }

  if (!best || best.sim < SEMANTIC_THRESHOLD) {
    return null;
  }

  return {
    found: true,
    kind: 'tutorial',
    tutorial_slug: best.row.slug,
    deep_link: `/ajuda/v/${best.row.slug}`,
    title: best.row.title,
    duration_sec: best.row.duration_sec,
    preview_thumbnail: best.row.bunny_thumbnail_url,
    semanticSimilarity: best.sim,
  };
}

function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length) return 0;
  let dot = 0, magA = 0, magB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    magA += a[i] * a[i];
    magB += b[i] * b[i];
  }
  return magA && magB ? dot / (Math.sqrt(magA) * Math.sqrt(magB)) : 0;
}
