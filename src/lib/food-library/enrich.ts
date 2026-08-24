/**
 * Enriquece nutriments_extra dos itens com barcode via OFF API.
 * Reutilizado pelo cron noturno (consolidado em tokens-recalc-cap) e pelo
 * endpoint manual /api/cron/enrich-nutriments.
 *
 * Estratégia rate-limit-safe:
 *  - Delay configurável entre requests (default 600ms)
 *  - Para no primeiro 429 (rate limit) — tenta de novo na próxima execução
 *  - Idempotente: só pega itens com `nutriments_extra IS NULL`
 */

import type { SupabaseClient } from "@supabase/supabase-js";

const USER_AGENT = "Apexy-FoodLibrary/1.0 (https://apexy.com.br; contato@apexy.com.br)";

function num(v: unknown): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function r2(n: number | null): number | null {
  return n === null ? null : Math.round(n * 100) / 100;
}

/** Mapeia OFF nutriments → estrutura JSON consistente. */
function extractExtra(nutriments: Record<string, unknown> | null | undefined): Record<string, unknown> | null {
  const n = nutriments || {};
  const out: Record<string, number> = {};

  // Gorduras detalhadas
  const sat = num(n["saturated-fat_100g"]); if (sat !== null) out.saturated_fat_g = r2(sat)!;
  const trans = num(n["trans-fat_100g"]); if (trans !== null) out.trans_fat_g = r2(trans)!;
  const mono = num(n["monounsaturated-fat_100g"]); if (mono !== null) out.monounsaturated_fat_g = r2(mono)!;
  const poly = num(n["polyunsaturated-fat_100g"]); if (poly !== null) out.polyunsaturated_fat_g = r2(poly)!;
  const o3 = num(n["omega-3-fat_100g"]); if (o3 !== null) out.omega_3_g = r2(o3)!;
  const o6 = num(n["omega-6-fat_100g"]); if (o6 !== null) out.omega_6_g = r2(o6)!;
  const chol = num(n.cholesterol_100g); if (chol !== null) out.cholesterol_mg = Math.round(chol * 1000);

  // Açúcares
  const sug = num(n.sugars_100g); if (sug !== null) out.sugars_g = r2(sug)!;
  const addSug = num(n["added-sugars_100g"]); if (addSug !== null) out.added_sugars_g = r2(addSug)!;

  // Sal direto rótulo
  const salt = num(n.salt_100g); if (salt !== null) out.salt_g = r2(salt)!;

  // Minerais (mg) — OFF dá em g
  const minerals: Array<[string, string]> = [
    ["calcium_100g", "calcium_mg"],
    ["iron_100g", "iron_mg"],
    ["potassium_100g", "potassium_mg"],
    ["magnesium_100g", "magnesium_mg"],
    ["zinc_100g", "zinc_mg"],
    ["phosphorus_100g", "phosphorus_mg"],
    ["copper_100g", "copper_mg"],
  ];
  for (const [src, dst] of minerals) {
    const v = num(n[src]);
    if (v !== null) out[dst] = Math.round(v * 1000);
  }

  // Vitaminas
  const vA = num(n["vitamin-a_100g"]); if (vA !== null) out.vitamin_a_mcg = Math.round(vA * 1_000_000);
  const vC = num(n["vitamin-c_100g"]); if (vC !== null) out.vitamin_c_mg = Math.round(vC * 1000);
  const vD = num(n["vitamin-d_100g"]); if (vD !== null) out.vitamin_d_mcg = Math.round(vD * 1_000_000);
  const vE = num(n["vitamin-e_100g"]); if (vE !== null) out.vitamin_e_mg = r2(vE * 1000)!;
  const vK = num(n["vitamin-k_100g"]); if (vK !== null) out.vitamin_k_mcg = Math.round(vK * 1_000_000);
  const b1 = num(n["vitamin-b1_100g"]); if (b1 !== null) out.vitamin_b1_mg = r2(b1 * 1000)!;
  const b2 = num(n["vitamin-b2_100g"]); if (b2 !== null) out.vitamin_b2_mg = r2(b2 * 1000)!;
  const b6 = num(n["vitamin-b6_100g"]); if (b6 !== null) out.vitamin_b6_mg = r2(b6 * 1000)!;
  const b12 = num(n["vitamin-b12_100g"]); if (b12 !== null) out.vitamin_b12_mcg = r2(b12 * 1_000_000)!;
  const niac = num(n["vitamin-pp_100g"]); if (niac !== null) out.niacin_mg = r2(niac * 1000)!;
  const fol = num(n.folates_100g); if (fol !== null) out.folate_mcg = Math.round(fol * 1_000_000);

  // Outros
  const caf = num(n.caffeine_100g); if (caf !== null) out.caffeine_mg = Math.round(caf * 1000);
  const alc = num(n.alcohol_100g); if (alc !== null) out.alcohol_g = r2(alc)!;

  return Object.keys(out).length > 0 ? out : null;
}

interface EnrichBatchOptions {
  maxItems?: number;     // quantos processar nesta execução
  delayMs?: number;      // intervalo entre fetches OFF
  abortOnRateLimit?: boolean; // se true (default), para no primeiro 429
}

interface EnrichBatchResult {
  done: number;
  skipped: number;       // OFF sem nutriments válidos
  errored: number;
  rateLimited: boolean;  // se interrompido por 429
}

/**
 * Processa N itens com barcode + nutriments_extra=null. Retorna estatísticas.
 * Não joga: erros de rede/HTTP individuais são contabilizados e o loop segue.
 */
export async function enrichNutrimentsBatch(
  sb: SupabaseClient,
  options: EnrichBatchOptions = {},
): Promise<EnrichBatchResult> {
  const { maxItems = 50, delayMs = 600, abortOnRateLimit = true } = options;

  const { data: items, error } = await sb
    .from("food_library")
    .select("id, barcode")
    .not("barcode", "is", null)
    .is("nutriments_extra", null)
    .limit(maxItems);

  if (error || !items) {
    return { done: 0, skipped: 0, errored: 1, rateLimited: false };
  }

  let done = 0, skipped = 0, errored = 0, rateLimited = false;

  for (const item of items as Array<{ id: string; barcode: string }>) {
    const url = `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(item.barcode)}.json?fields=nutriments`;
    try {
      const r = await fetch(url, { headers: { "User-Agent": USER_AGENT } });
      if (r.status === 429) {
        rateLimited = true;
        if (abortOnRateLimit) break;
        errored++;
        continue;
      }
      if (!r.ok) { errored++; continue; }
      const json = await r.json();
      if (json.status !== 1 || !json.product) { skipped++; continue; }
      const extra = extractExtra(json.product.nutriments);
      if (!extra) { skipped++; continue; }
      extra.source = "openfoodfacts";
      extra.fetched_at = new Date().toISOString();
      const { error: upErr } = await sb
        .from("food_library")
        .update({ nutriments_extra: extra })
        .eq("id", item.id);
      if (upErr) { errored++; continue; }
      done++;
    } catch {
      errored++;
    }
    if (delayMs > 0) await new Promise((r) => setTimeout(r, delayMs));
  }

  return { done, skipped, errored, rateLimited };
}
