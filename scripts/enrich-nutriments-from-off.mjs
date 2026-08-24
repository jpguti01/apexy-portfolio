#!/usr/bin/env node
/**
 * Enriquece nutriments_extra dos itens com barcode via OFF API individual.
 * Pra cada barcode no DB, chama https://world.openfoodfacts.org/api/v2/product/{barcode}
 * e popula campos ricos (saturated_fat, sugars, vitamins, minerais).
 *
 * Idempotente: pula itens que já têm nutriments_extra populado (a menos que --force).
 *
 * Uso:
 *   node scripts/enrich-nutriments-from-off.mjs               (todos sem extra)
 *   node scripts/enrich-nutriments-from-off.mjs --limit 50    (só primeiros 50)
 *   node scripts/enrich-nutriments-from-off.mjs --force       (re-fetch tudo)
 */

import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) { console.error("Missing env"); process.exit(1); }

const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, cur, i, arr) => {
    if (cur.startsWith("--")) acc.push([cur.slice(2), arr[i + 1] ?? "true"]);
    return acc;
  }, []),
);
const LIMIT = args.limit ? Number(args.limit) : Infinity;
const FORCE = args.force === "true";

const USER_AGENT = "Apexy-FoodLibrary/1.0 (https://apexy.com.br; contato@apexy.com.br)";
const supabase = createClient(url, key, { auth: { persistSession: false } });

console.log(`Force: ${FORCE} | Limit: ${LIMIT === Infinity ? "all" : LIMIT}`);
console.log("Carregando itens com barcode...");

// Paginate
const PAGE_SIZE = 1000;
const items = [];
for (let page = 0; ; page++) {
  let q = supabase
    .from("food_library")
    .select("id, barcode, nutriments_extra")
    .not("barcode", "is", null)
    .order("id")
    .range(page * PAGE_SIZE, (page + 1) * PAGE_SIZE - 1);
  const { data, error } = await q;
  if (error) { console.error(error.message); process.exit(1); }
  items.push(...data);
  if (data.length < PAGE_SIZE) break;
}
console.log(`${items.length} itens com barcode.`);

const todo = FORCE ? items : items.filter((i) => !i.nutriments_extra);
console.log(`${todo.length} a processar (${items.length - todo.length} já enriquecidos).`);

const targets = todo.slice(0, LIMIT);

function num(v) {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function r2(n) { return n === null ? null : Math.round(n * 100) / 100; }

/** Mapeia OFF nutriments → nosso formato consistente */
function extractExtra(nutriments) {
  const n = nutriments || {};
  const out = {};

  // Gorduras detalhadas
  if (num(n["saturated-fat_100g"]) !== null) out.saturated_fat_g = r2(num(n["saturated-fat_100g"]));
  if (num(n["trans-fat_100g"]) !== null) out.trans_fat_g = r2(num(n["trans-fat_100g"]));
  if (num(n["monounsaturated-fat_100g"]) !== null) out.monounsaturated_fat_g = r2(num(n["monounsaturated-fat_100g"]));
  if (num(n["polyunsaturated-fat_100g"]) !== null) out.polyunsaturated_fat_g = r2(num(n["polyunsaturated-fat_100g"]));
  if (num(n["omega-3-fat_100g"]) !== null) out.omega_3_g = r2(num(n["omega-3-fat_100g"]));
  if (num(n["omega-6-fat_100g"]) !== null) out.omega_6_g = r2(num(n["omega-6-fat_100g"]));
  if (num(n.cholesterol_100g) !== null) out.cholesterol_mg = Math.round(num(n.cholesterol_100g) * 1000);

  // Açúcares
  if (num(n.sugars_100g) !== null) out.sugars_g = r2(num(n.sugars_100g));
  if (num(n["added-sugars_100g"]) !== null) out.added_sugars_g = r2(num(n["added-sugars_100g"]));

  // Sal (já temos sodium em outra coluna, mas salt é direto do rótulo BR)
  if (num(n.salt_100g) !== null) out.salt_g = r2(num(n.salt_100g));

  // Minerais (mg)
  for (const [src, dst] of [
    ["calcium_100g", "calcium_mg"],
    ["iron_100g", "iron_mg"],
    ["potassium_100g", "potassium_mg"],
    ["magnesium_100g", "magnesium_mg"],
    ["zinc_100g", "zinc_mg"],
    ["phosphorus_100g", "phosphorus_mg"],
    ["copper_100g", "copper_mg"],
  ]) {
    const v = num(n[src]);
    if (v !== null) out[dst] = Math.round(v * 1000);
  }

  // Vitaminas
  if (num(n["vitamin-a_100g"]) !== null) out.vitamin_a_mcg = Math.round(num(n["vitamin-a_100g"]) * 1000000); // OFF dá em g equivalente RAE
  if (num(n["vitamin-c_100g"]) !== null) out.vitamin_c_mg = Math.round(num(n["vitamin-c_100g"]) * 1000);
  if (num(n["vitamin-d_100g"]) !== null) out.vitamin_d_mcg = Math.round(num(n["vitamin-d_100g"]) * 1000000);
  if (num(n["vitamin-e_100g"]) !== null) out.vitamin_e_mg = r2(num(n["vitamin-e_100g"]) * 1000);
  if (num(n["vitamin-k_100g"]) !== null) out.vitamin_k_mcg = Math.round(num(n["vitamin-k_100g"]) * 1000000);
  if (num(n["vitamin-b1_100g"]) !== null) out.vitamin_b1_mg = r2(num(n["vitamin-b1_100g"]) * 1000);
  if (num(n["vitamin-b2_100g"]) !== null) out.vitamin_b2_mg = r2(num(n["vitamin-b2_100g"]) * 1000);
  if (num(n["vitamin-b6_100g"]) !== null) out.vitamin_b6_mg = r2(num(n["vitamin-b6_100g"]) * 1000);
  if (num(n["vitamin-b12_100g"]) !== null) out.vitamin_b12_mcg = r2(num(n["vitamin-b12_100g"]) * 1000000);
  if (num(n["vitamin-pp_100g"]) !== null) out.niacin_mg = r2(num(n["vitamin-pp_100g"]) * 1000);
  if (num(n.folates_100g) !== null) out.folate_mcg = Math.round(num(n.folates_100g) * 1000000);

  // Outros
  if (num(n.caffeine_100g) !== null) out.caffeine_mg = Math.round(num(n.caffeine_100g) * 1000);
  if (num(n.alcohol_100g) !== null) out.alcohol_g = r2(num(n.alcohol_100g));

  return Object.keys(out).length > 0 ? out : null;
}

let done = 0, skipped = 0, errored = 0;
const startedAt = Date.now();

for (const item of targets) {
  const url = `https://world.openfoodfacts.org/api/v2/product/${item.barcode}.json?fields=nutriments,product_name`;
  try {
    const r = await fetch(url, { headers: { "User-Agent": USER_AGENT } });
    if (!r.ok) {
      errored++;
      if (done % 50 === 0 || errored < 10) console.log(`  ${item.barcode}: HTTP ${r.status}`);
      continue;
    }
    const json = await r.json();
    if (json.status !== 1 || !json.product) { skipped++; continue; }
    const extra = extractExtra(json.product.nutriments);
    if (!extra) { skipped++; continue; }
    extra.source = "openfoodfacts";
    extra.fetched_at = new Date().toISOString();
    const { error } = await supabase
      .from("food_library")
      .update({ nutriments_extra: extra })
      .eq("id", item.id);
    if (error) { errored++; console.error(`  ${item.barcode}: ${error.message}`); continue; }
    done++;
    if (done % 50 === 0) {
      const rate = (done / ((Date.now() - startedAt) / 1000)).toFixed(1);
      console.log(`  ${done} done, ${skipped} skipped, ${errored} errored — ${rate} items/s`);
    }
    // Rate limit gentle
    await new Promise((r) => setTimeout(r, 150));
  } catch (e) {
    errored++;
    console.error(`  ${item.barcode}: ${e.message}`);
  }
}

console.log(`\n✓ Done. ${done} enriched, ${skipped} skipped (no nutriments), ${errored} errored.`);
