#!/usr/bin/env node
/**
 * Enriquece peso real da embalagem dos itens com barcode via OFF API.
 *
 * Pra cada item com barcode + ref_weight_g=100 (default OFF import), busca
 * `product_quantity` em OFF (peso líquido em gramas/ml da embalagem) e atualiza:
 *   - ref_qty = 1
 *   - unit    = inferido (lata, pacote, garrafa, unidade) por keyword/category
 *   - ref_weight_g = peso da embalagem
 *   - macros (protein_g, fat_g, carbs_g, fiber_g, sodium_mg, calories) ESCALADOS
 *     proporcionalmente — pra manter per100g consistente.
 *
 * Idempotente: pula itens com ref_weight_g != 100 (já customizados) a menos --force.
 *
 * Uso:
 *   node scripts/enrich-package-quantity-from-off.mjs              (todos com ref_weight_g=100)
 *   node scripts/enrich-package-quantity-from-off.mjs --limit 100  (primeiros 100)
 *   node scripts/enrich-package-quantity-from-off.mjs --dry        (não escreve)
 *   node scripts/enrich-package-quantity-from-off.mjs --force      (re-escreve mesmo se já mudou)
 */

import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) { console.error("Missing env"); process.exit(1); }

const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, cur, i, arr) => {
    if (cur.startsWith("--")) acc.push([cur.slice(2), arr[i + 1]?.startsWith("--") ? "true" : (arr[i + 1] ?? "true")]);
    return acc;
  }, []),
);
const LIMIT = args.limit ? Number(args.limit) : Infinity;
const FORCE = args.force === "true";
const DRY = args.dry === "true";

const USER_AGENT = "Apexy-FoodLibrary/1.0 (https://apexy.com.br; contato@apexy.com.br)";
const sb = createClient(url, key, { auth: { persistSession: false } });

// Limites sanity: pesos plausíveis pra uma embalagem
const MIN_WEIGHT = 5;       // <5g é provavelmente erro
const MAX_WEIGHT = 5000;    // >5kg quase nunca é uma embalagem unitária

console.log(`Force: ${FORCE} | Dry: ${DRY} | Limit: ${LIMIT === Infinity ? "all" : LIMIT}`);
console.log("Carregando itens com barcode + ref_weight_g=100...");

const PAGE_SIZE = 1000;
const items = [];
for (let page = 0; ; page++) {
  let q = sb
    .from("food_library")
    .select("id, name, barcode, category, unit, ref_qty, ref_weight_g, protein_g, fat_g, carbs_g, fiber_g, sodium_mg, calories")
    .not("barcode", "is", null)
    .order("id")
    .range(page * PAGE_SIZE, (page + 1) * PAGE_SIZE - 1);
  const { data, error } = await q;
  if (error) { console.error(error.message); process.exit(1); }
  items.push(...data);
  if (data.length < PAGE_SIZE) break;
}
console.log(`${items.length} itens com barcode.`);

const todo = FORCE ? items : items.filter((i) => Number(i.ref_weight_g) === 100 && Number(i.ref_qty) === 100);
console.log(`${todo.length} candidatos (ref_weight_g=100).`);

const targets = todo.slice(0, LIMIT);

/** Infere a unidade pela combinação de nome + categoria. */
function inferUnit(name, category, packagingTags) {
  const t = `${name} ${category ?? ""}`.toLowerCase();
  const pkg = (packagingTags ?? []).join(" ").toLowerCase();
  // ordem importa: mais específico primeiro
  if (/\blata\b/.test(t) || /can|tin/.test(pkg)) return "lata";
  if (/\bgarrafa\b/.test(t) || /bottle/.test(pkg)) return "garrafa";
  if (/\bpote\b/.test(t) || /jar|tub/.test(pkg)) return "pote";
  if (/\bsach[eê]\b/.test(t) || /sachet/.test(pkg)) return "sachê";
  if (/\bcaixinha\b|\btetra\b/.test(t) || /tetra/.test(pkg)) return "caixinha";
  if (/\bcaixa\b/.test(t) || /box/.test(pkg)) return "caixa";
  if (/\bpacote\b|\bpct\b/.test(t) || /pack|bag/.test(pkg)) return "pacote";
  if (/\bbarra\b|\bbar\b/.test(t)) return "barra";
  if (/\bbiscoito\b|\bbolacha\b|\bcookie\b/.test(t)) return "pacote";
  // fallback genérico
  return "embalagem";
}

/** OFF retorna product_quantity em string. Tentamos parsear como número (gramas). */
function parseQuantity(p) {
  // 1) numérico direto
  const num = Number(p.product_quantity);
  if (Number.isFinite(num) && num >= MIN_WEIGHT && num <= MAX_WEIGHT) return num;
  // 2) string "170 g", "1.5 kg", "500 ml"
  const q = String(p.quantity ?? "").toLowerCase().trim();
  const m = q.match(/([\d.,]+)\s*(kg|g|l|ml)/);
  if (!m) return null;
  const v = parseFloat(m[1].replace(",", "."));
  if (!Number.isFinite(v)) return null;
  let grams = v;
  if (m[2] === "kg") grams = v * 1000;
  else if (m[2] === "l") grams = v * 1000;
  // ml e g: 1:1 (densidade ~1 pra fins de porção alimentar)
  if (grams >= MIN_WEIGHT && grams <= MAX_WEIGHT) return grams;
  return null;
}

let updated = 0, skipped = 0, errored = 0;
const startedAt = Date.now();
const sample = [];

async function fetchWithBackoff(apiUrl) {
  for (let attempt = 1; attempt <= 4; attempt++) {
    const r = await fetch(apiUrl, { headers: { "User-Agent": USER_AGENT } });
    if (r.status !== 429) return r;
    const wait = 5000 * attempt;
    console.log(`    429 — backoff ${wait}ms (tentativa ${attempt}/4)`);
    await new Promise((res) => setTimeout(res, wait));
  }
  return { ok: false, status: 429, json: async () => ({}) };
}

for (const item of targets) {
  const apiUrl = `https://world.openfoodfacts.org/api/v2/product/${item.barcode}.json?fields=product_quantity,quantity,packaging_tags,product_name`;
  try {
    const r = await fetchWithBackoff(apiUrl);
    if (r.status === 429) {
      console.error(`  ${item.barcode}: 429 persistente — abortando`);
      break;
    }
    if (!r.ok) { errored++; continue; }
    const json = await r.json();
    if (json.status !== 1 || !json.product) { skipped++; continue; }

    const grams = parseQuantity(json.product);
    if (grams === null) { skipped++; continue; }

    const newUnit = inferUnit(item.name, item.category, json.product.packaging_tags);
    const factor = grams / 100; // macros estão por 100g (ref_weight_g=100)

    const update = {
      ref_qty: 1,
      unit: newUnit,
      ref_weight_g: Math.round(grams),
      protein_g: Math.round(Number(item.protein_g) * factor * 100) / 100,
      fat_g: Math.round(Number(item.fat_g) * factor * 100) / 100,
      carbs_g: Math.round(Number(item.carbs_g) * factor * 100) / 100,
      calories: Math.round(Number(item.calories) * factor),
    };
    if (item.fiber_g !== null) update.fiber_g = Math.round(Number(item.fiber_g) * factor * 100) / 100;
    if (item.sodium_mg !== null) update.sodium_mg = Math.round(Number(item.sodium_mg) * factor);

    if (sample.length < 5) {
      sample.push({
        name: item.name,
        from: `${item.ref_qty} ${item.unit} = ${item.ref_weight_g}g`,
        to: `${update.ref_qty} ${update.unit} = ${update.ref_weight_g}g`,
        proteinScale: `${item.protein_g} → ${update.protein_g}`,
      });
    }

    if (DRY) { updated++; continue; }

    const { error } = await sb
      .from("food_library")
      .update(update)
      .eq("id", item.id);
    if (error) { errored++; console.error(`  ${item.barcode}: ${error.message}`); continue; }
    updated++;
    if (updated % 50 === 0) {
      const rate = (updated / ((Date.now() - startedAt) / 1000)).toFixed(1);
      console.log(`  ${updated} updated, ${skipped} skipped, ${errored} errored — ${rate} items/s`);
    }
    await new Promise((r) => setTimeout(r, 1500));
  } catch (e) {
    errored++;
    console.error(`  ${item.barcode}: ${e.message}`);
  }
}

console.log(`\n✓ Done. ${updated} updated, ${skipped} skipped (sem product_quantity), ${errored} errored.`);
if (sample.length > 0) {
  console.log("\nAmostras das primeiras alterações:");
  for (const s of sample) {
    console.log(`  • ${s.name}`);
    console.log(`    de: ${s.from}`);
    console.log(`    pra: ${s.to}  (proteína: ${s.proteinScale})`);
  }
}
