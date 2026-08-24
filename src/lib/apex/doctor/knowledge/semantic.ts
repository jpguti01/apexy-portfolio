import OpenAI from "openai";
import type { SupabaseAdminClient } from "../types";

/**
 * Busca semântica nos chunks indexados em apex_knowledge_chunks.
 *
 * Pipeline:
 *   1. Embedding da query via OpenAI text-embedding-3-small (1536 dim)
 *   2. RPC match_apex_knowledge pgvector cosine similarity (HNSW index)
 *   3. Top-K chunks com score >= threshold
 *
 * Caso a OpenAI ou pgvector falhe (env não setada, tabela vazia), retorna
 * `null` e o caller faz fallback pra busca keyword.
 */

export interface SemanticMatch {
  slug: string;
  title: string;
  category: string;
  tags: string[];
  level: string;
  sources: string[];
  content: string;
  similarity: number;
}

let openaiClient: OpenAI | null = null;

function getOpenAI(): OpenAI | null {
  if (openaiClient) return openaiClient;
  const key = process.env.OPENAI_API_KEY;
  if (!key) return null;
  openaiClient = new OpenAI({ apiKey: key });
  return openaiClient;
}

export async function semanticSearchKnowledge(
  query: string,
  supabase: SupabaseAdminClient,
  opts: { threshold?: number; limit?: number } = {},
): Promise<SemanticMatch[] | null> {
  const openai = getOpenAI();
  if (!openai) return null;
  if (!query || query.trim().length < 2) return [];

  try {
    const { data: embeddingResp } = await openai.embeddings.create({
      model: "text-embedding-3-small",
      input: query.trim(),
    }).then((r) => ({ data: r.data[0]?.embedding ?? null }))
      .catch(() => ({ data: null }));

    if (!embeddingResp) return null;

    const { data, error } = await supabase.rpc("match_apex_knowledge", {
      query_embedding: JSON.stringify(embeddingResp),
      match_threshold: opts.threshold ?? 0.35,
      match_limit: opts.limit ?? 5,
    });

    if (error) {
      console.warn("[apex/semantic] RPC failed:", error.message);
      return null;
    }
    if (!data || data.length === 0) return [];

    return data.map((row) => ({
      slug: row.slug,
      title: row.title,
      category: row.category,
      tags: row.tags ?? [],
      level: row.level,
      sources: row.sources ?? [],
      content: row.content,
      similarity: row.similarity,
    }));
  } catch (err) {
    console.warn("[apex/semantic] unexpected error:", err);
    return null;
  }
}
