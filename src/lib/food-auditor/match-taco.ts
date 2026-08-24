import type { SupabaseClient } from "@supabase/supabase-js";
import { normalizeFoodName, jaccardSimilarity } from "./normalize";

export interface TacoMatch {
  taco_id: string;
  name_pt: string;
  category: string | null;
  kcal_per_100g: number;
  protein_g_per_100g: number;
  fat_g_per_100g: number;
  carbs_g_per_100g: number;
  fiber_g_per_100g: number | null;
  sodium_mg_per_100g: number | null;
  match_score: number;
}

/**
 * Busca até `limit` candidatos TACO pra um food name.
 * Usa pg_trgm similarity index (gin_trgm_ops em name_normalized) + Jaccard re-rank.
 * Threshold mínimo: 0.3 (trigram) — alimentos muito distantes não voltam.
 */
export async function matchTacoReference(
  sb: SupabaseClient,
  foodName: string,
  limit = 3,
): Promise<TacoMatch[]> {
  const normalized = normalizeFoodName(foodName);
  if (normalized.length < 3) return [];

  // pg_trgm <-> similarity operator funciona via raw SQL.
  // Threshold: similarity() > 0.3 — conservador pra evitar falsos positivos
  // em casos genéricos ("Arroz" matchando todo arroz).
  const { data, error } = await sb.rpc("taco_reference_search", {
    p_query: normalized,
    p_limit: limit * 3, // pega mais e re-rank
  });

  if (error) {
    // RPC pode não existir — fallback pra LIKE simples
    const tokens = normalized.split(" ").filter((t) => t.length > 2).slice(0, 3);
    if (tokens.length === 0) return [];
    const pattern = `%${tokens[0]}%`;
    const { data: fallback } = await sb
      .from("taco_reference")
      .select("taco_id, name_pt, name_normalized, category, kcal_per_100g, protein_g_per_100g, fat_g_per_100g, carbs_g_per_100g, fiber_g_per_100g, sodium_mg_per_100g")
      .ilike("name_normalized", pattern)
      .limit(limit * 3);
    return rerank(fallback ?? [], normalized, limit);
  }

  return rerank(data ?? [], normalized, limit);
}

function rerank(
  rows: Array<{
    taco_id: string;
    name_pt: string;
    name_normalized: string;
    category: string | null;
    kcal_per_100g: number;
    protein_g_per_100g: number;
    fat_g_per_100g: number;
    carbs_g_per_100g: number;
    fiber_g_per_100g: number | null;
    sodium_mg_per_100g: number | null;
  }>,
  normalizedQuery: string,
  limit: number,
): TacoMatch[] {
  return rows
    .map((row) => ({
      taco_id: row.taco_id,
      name_pt: row.name_pt,
      category: row.category,
      kcal_per_100g: row.kcal_per_100g,
      protein_g_per_100g: row.protein_g_per_100g,
      fat_g_per_100g: row.fat_g_per_100g,
      carbs_g_per_100g: row.carbs_g_per_100g,
      fiber_g_per_100g: row.fiber_g_per_100g,
      sodium_mg_per_100g: row.sodium_mg_per_100g,
      match_score: jaccardSimilarity(normalizedQuery, row.name_normalized),
    }))
    .filter((m) => m.match_score > 0.15)
    .sort((a, b) => b.match_score - a.match_score)
    .slice(0, limit);
}
