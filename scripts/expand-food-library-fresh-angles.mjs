#!/usr/bin/env node
/**
 * Variante do expand: ataca ângulos diferentes da OFF API que NÃO foram
 * exauridos pelas estratégias populares-BR. Pra rodar quando o sweep
 * principal plateia.
 *
 * Ângulos:
 *  1. search_terms com palavras-chave PT brasileiras (achar produtos
 *     que nao apareceram em categorias_tags ou brands_tags)
 *  2. created_t desc (produtos recém-adicionados na OFF, ainda pouco
 *     conhecidos mas com macros válidos)
 *  3. countries_tags em paises vizinhos (argentina, uruguai, portugal)
 *     com produtos que tambem chegam ao BR
 *
 * Uso:
 *   node --env-file=.env.local scripts/expand-food-library-fresh-angles.mjs --target 10000
 */

import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) { console.error("Missing env"); process.exit(1); }

const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, cur, i, arr) => {
    if (cur.startsWith("--")) {
      const next = arr[i + 1];
      acc.push([cur.slice(2), next && !next.startsWith("--") ? next : "true"]);
    }
    return acc;
  }, []),
);
const TARGET = Number(args.target ?? 10000);
const THROTTLE_MS = Number(args.delay ?? 700);

const USER_AGENT = "Apexy-FoodLibrary/1.0 (https://apexy.com.br; contato@apexy.com.br)";
const supabase = createClient(url, key, { auth: { persistSession: false } });

function flog(msg) { process.stderr.write(msg + "\n"); }

const STRATEGIES = [
  // Keywords PT brasileiras populares — busca de texto, traz produtos não-tag
  { kind: "search", value: "leite", label: "Search: leite", maxPages: 8 },
  { kind: "search", value: "pão", label: "Search: pão", maxPages: 8 },
  { kind: "search", value: "queijo", label: "Search: queijo", maxPages: 8 },
  { kind: "search", value: "iogurte", label: "Search: iogurte", maxPages: 8 },
  { kind: "search", value: "biscoito", label: "Search: biscoito", maxPages: 10 },
  { kind: "search", value: "bolo", label: "Search: bolo", maxPages: 6 },
  { kind: "search", value: "frango", label: "Search: frango", maxPages: 6 },
  { kind: "search", value: "arroz", label: "Search: arroz", maxPages: 6 },
  { kind: "search", value: "feijão", label: "Search: feijão", maxPages: 5 },
  { kind: "search", value: "azeite", label: "Search: azeite", maxPages: 5 },
  { kind: "search", value: "café", label: "Search: café", maxPages: 8 },
  { kind: "search", value: "chocolate", label: "Search: chocolate", maxPages: 10 },
  { kind: "search", value: "suco", label: "Search: suco", maxPages: 8 },
  { kind: "search", value: "refrigerante", label: "Search: refrigerante", maxPages: 6 },
  { kind: "search", value: "salgadinho", label: "Search: salgadinho", maxPages: 6 },
  { kind: "search", value: "sorvete", label: "Search: sorvete", maxPages: 5 },
  { kind: "search", value: "achocolatado", label: "Search: achocolatado", maxPages: 5 },
  { kind: "search", value: "manteiga", label: "Search: manteiga", maxPages: 4 },
  { kind: "search", value: "macarrão", label: "Search: macarrão", maxPages: 6 },
  { kind: "search", value: "molho", label: "Search: molho", maxPages: 6 },
  { kind: "search", value: "tempero", label: "Search: tempero", maxPages: 5 },
  { kind: "search", value: "barra cereal", label: "Search: barra cereal", maxPages: 5 },
  { kind: "search", value: "whey", label: "Search: whey", maxPages: 6 },
  { kind: "search", value: "proteína", label: "Search: proteína", maxPages: 6 },
  { kind: "search", value: "integral", label: "Search: integral", maxPages: 8 },
  { kind: "search", value: "zero", label: "Search: zero", maxPages: 8 },
  { kind: "search", value: "light", label: "Search: light", maxPages: 6 },
  { kind: "search", value: "diet", label: "Search: diet", maxPages: 5 },
  { kind: "search", value: "orgânico", label: "Search: orgânico", maxPages: 5 },
  { kind: "search", value: "vegano", label: "Search: vegano", maxPages: 4 },
  // Sort by created_t — produtos novos OFF (escapam dos populares)
  { kind: "country-newest", value: "brazil", label: "BR newest", maxPages: 30 },
  { kind: "country-newest", value: "argentina", label: "AR newest", maxPages: 15 },
  { kind: "country-newest", value: "portugal", label: "PT newest", maxPages: 15 },
  { kind: "country-newest", value: "uruguay", label: "UY newest", maxPages: 10 },
];

const CATEGORY_MAP = [
  { match: ["beverages", "drinks", "waters", "juices", "soft-drinks", "energy-drinks", "teas", "coffees", "alcoholic-beverages", "plant-milks", "non-sugared-beverages"], cat: "Bebidas" },
  { match: ["dairies", "dairy", "milks", "yogurts", "cheeses", "butters", "creams", "fermented-milk-products", "dairy-desserts"], cat: "Laticínios" },
  { match: ["meats", "beef", "chicken", "pork", "poultry", "fishes", "seafood", "eggs", "legumes", "tofu", "sausages", "ham", "cold-cuts", "charcuteries", "burgers", "fishes-and-seafood"], cat: "Proteínas" },
  { match: ["fruits", "fresh-fruits", "frozen-fruits", "dried-fruits", "fruit-juices"], cat: "Frutas" },
  { match: ["vegetables", "fresh-vegetables", "salads", "leafy-vegetables", "root-vegetables", "fruits-and-vegetables"], cat: "Legumes" },
  { match: ["cereals-and-potatoes", "cereals", "breads", "pastas", "rice", "pasta", "biscuits", "crackers", "breakfast-cereals", "potatoes", "biscuits-and-cakes", "cakes"], cat: "Carboidratos" },
  { match: ["fats", "oils", "vegetable-fats", "nuts", "seeds", "olive-oils", "fats-and-sauces"], cat: "Gorduras" },
  { match: ["dietary-supplements", "sports-nutrition", "protein-shakes", "protein-bars"], cat: "Suplementos" },
  { match: ["meals", "prepared-meals", "ready-meals", "frozen-meals", "pizzas", "soups", "sandwiches"], cat: "Refeição" },
  { match: ["snacks", "sweet-snacks", "salty-snacks", "desserts", "chocolates", "candies", "sweets", "ice-creams", "condiments", "sauces", "spreads", "honeys", "sugars", "spices", "sweeteners"], cat: "Outros" },
];

function mapCategory(t) {
  if (!Array.isArray(t)) return null;
  const slugs = t.map((x) => String(x).split(":").pop().toLowerCase());
  for (const s of slugs) for (const { match, cat } of CATEGORY_MAP) if (match.includes(s)) return cat;
  return "Outros"; // fallback — não descarta items só por categoria
}

function num(v) { if (v === null || v === undefined || v === "") return null; const n = Number(v); return Number.isFinite(n) ? n : null; }
function r1(n) { return Math.round(n * 10) / 10; }
function normalizeName(s) { if (!s) return null; return String(s).replace(/\s+/g, " ").replace(/['"\\]/g, "").trim().slice(0, 200); }
function pickBrand(b) { if (!b) return null; const f = String(b).split(",")[0]?.trim(); if (!f || f.length < 2) return null; return f.charAt(0).toUpperCase() + f.slice(1); }

function isQualityProduct(p) {
  const n = p.nutriments || {};
  const protein = num(n.proteins_100g);
  const carbs = num(n.carbohydrates_100g);
  const fat = num(n.fat_100g);
  const kcal = num(n["energy-kcal_100g"]);
  if (protein === null || carbs === null || fat === null) return false;
  if (protein < 0 || protein > 100 || carbs < 0 || carbs > 100 || fat < 0 || fat > 100) return false;
  if (protein + carbs + fat > 105) return false;
  const expected = protein * 4 + carbs * 4 + fat * 9;
  if (kcal !== null && Math.abs(kcal - expected) > expected * 0.4 + 50) return false;
  const name = normalizeName(p.product_name);
  if (!name || name.length < 3) return false;
  if (/^untitled|^test |^produto sem|^---|^\.\.\.$|^xxx/i.test(name)) return false;
  const img = p.image_front_small_url || p.image_front_url;
  if (!img) return false;
  return true;
}

async function fetchPage(strat, page) {
  const fields = ["code", "product_name", "brands", "categories_tags", "nutriments", "image_front_small_url", "image_front_url", "quantity"].join(",");
  const u = new URL("https://world.openfoodfacts.org/api/v2/search");
  if (strat.kind === "search") {
    u.searchParams.set("search_terms", strat.value);
    u.searchParams.set("sort_by", "popularity_key");
  } else if (strat.kind === "country-newest") {
    u.searchParams.set("countries_tags", strat.value);
    u.searchParams.set("sort_by", "created_t");
  }
  u.searchParams.set("fields", fields);
  u.searchParams.set("page_size", "100");
  u.searchParams.set("page", String(page));

  const backoff = [1500, 4000, 10000];
  for (let attempt = 0; attempt <= backoff.length; attempt++) {
    const controller = new AbortController();
    const tid = setTimeout(() => controller.abort(), 15000);
    try {
      const r = await fetch(u, { headers: { "User-Agent": USER_AGENT }, signal: controller.signal });
      clearTimeout(tid);
      if (r.status === 429) { flog("  ⚠️  429, pausa 30s"); await new Promise((res) => setTimeout(res, 30000)); continue; }
      if ((r.status === 503 || r.status === 504) && attempt < backoff.length) {
        await new Promise((res) => setTimeout(res, backoff[attempt]));
        continue;
      }
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return r.json();
    } catch (e) {
      clearTimeout(tid);
      if (attempt < backoff.length) { await new Promise((res) => setTimeout(res, backoff[attempt])); continue; }
      throw e;
    }
  }
  return null;
}

async function loadKeys() {
  flog("Loading dedup keys...");
  const sb = new Set(), nb = new Set();
  let page = 0; const SIZE = 1000;
  for (;;) {
    const { data } = await supabase.from("food_library").select("barcode, name, brand").order("id").range(page * SIZE, (page + 1) * SIZE - 1);
    if (!data || data.length === 0) break;
    for (const r of data) {
      if (r.barcode) sb.add(String(r.barcode).trim());
      nb.add(`${(r.name ?? "").toLowerCase().trim()}|${(r.brand ?? "").toLowerCase().trim()}`);
    }
    if (data.length < SIZE) break;
    page++;
  }
  flog(`  ${sb.size} barcodes, ${nb.size} name+brand`);
  return { sb, nb };
}

async function insertBatch(rows) {
  const { error, count } = await supabase.from("food_library").insert(rows, { count: "exact" });
  if (error) { flog(`  ❌ insert: ${error.message}`); return { ok: 0, err: rows.length }; }
  return { ok: count ?? rows.length, err: 0 };
}

async function main() {
  flog("=".repeat(60));
  flog(`Fresh angles expand — target ${TARGET}`);
  flog("=".repeat(60));

  const { count } = await supabase.from("food_library").select("*", { count: "exact", head: true }).eq("is_public", true);
  const gap = TARGET - (count ?? 0);
  flog(`Atual: ${count} | Alvo: ${TARGET} | Gap: ${gap}`);
  if (gap <= 0) { flog("Ja no alvo."); return; }

  const { sb: seenBarcodes, nb: seenNB } = await loadKeys();
  const stats = { kept: 0, skip_q: 0, skip_dedup: 0, inserted: 0 };
  const buffer = [];

  for (const strat of STRATEGIES) {
    if (stats.kept >= gap) break;
    flog(`\n→ ${strat.label}`);
    let consecutiveZero = 0;
    let consecutiveErrors = 0;
    for (let page = 1; page <= strat.maxPages; page++) {
      if (stats.kept >= gap) break;
      if (consecutiveZero >= 5) { flog(`  ⏭  skip — 5 zeros`); break; }
      if (consecutiveErrors >= 3) { flog(`  ⏭  skip — 3 erros`); break; }

      let data;
      try { data = await fetchPage(strat, page); consecutiveErrors = 0; }
      catch (e) { flog(`  page ${page}: ${e.message}`); consecutiveErrors++; continue; }
      if (!data || !data.products) { flog(`  page ${page}: vazio`); break; }
      const products = data.products;
      if (products.length === 0) break;

      let pk = 0;
      for (const p of products) {
        if (stats.kept >= gap) break;
        if (!isQualityProduct(p)) { stats.skip_q++; continue; }
        const name = normalizeName(p.product_name);
        const brand = pickBrand(p.brands);
        const category = mapCategory(p.categories_tags);
        const barcode = p.code ? String(p.code).trim() : null;
        if (barcode && seenBarcodes.has(barcode)) { stats.skip_dedup++; continue; }
        const nk = `${name.toLowerCase()}|${(brand ?? "").toLowerCase()}`;
        if (seenNB.has(nk)) { stats.skip_dedup++; continue; }

        const n = p.nutriments || {};
        const protein = r1(num(n.proteins_100g) ?? 0);
        const carbs = r1(num(n.carbohydrates_100g) ?? 0);
        const fat = r1(num(n.fat_100g) ?? 0);
        const fiber = r1(num(n.fiber_100g) ?? 0);
        const sodium = Math.round((num(n.sodium_100g) ?? 0) * 1000);
        const calories = Math.round(num(n["energy-kcal_100g"]) ?? (protein * 4 + carbs * 4 + fat * 9));
        const imageUrl = p.image_front_small_url || p.image_front_url;

        buffer.push({
          name, brand, category,
          unit: "g", ref_qty: 100, ref_weight_g: 100,
          protein_g: protein, fat_g: fat, carbs_g: carbs,
          fiber_g: fiber, sodium_mg: sodium, calories,
          is_public: true,
          required_tier: brand ? "pro" : "free",
          doctor_id: null,
          image_url: imageUrl,
          barcode,
        });
        if (barcode) seenBarcodes.add(barcode);
        seenNB.add(nk);
        stats.kept++; pk++;
      }

      if (pk === 0) consecutiveZero++; else consecutiveZero = 0;

      while (buffer.length >= 100) {
        const chunk = buffer.splice(0, 100);
        const { ok } = await insertBatch(chunk);
        stats.inserted += ok;
        flog(`  page ${page}: +${pk} kept (total: ${stats.kept}/${gap}) [inserted ${ok}]`);
      }

      if (page % 5 === 0) flog(`  ... page ${page}/${strat.maxPages} | total: ${stats.kept}/${gap}`);
      await new Promise((r) => setTimeout(r, THROTTLE_MS));
    }
  }

  if (buffer.length > 0) {
    const { ok } = await insertBatch(buffer);
    stats.inserted += ok;
  }

  flog("\n" + "=".repeat(60));
  flog(`RESULTADO: kept ${stats.kept} | inserted ${stats.inserted}`);
  flog(`Skips: ${stats.skip_q} quality, ${stats.skip_dedup} dedup`);
  const { count: final } = await supabase.from("food_library").select("*", { count: "exact", head: true }).eq("is_public", true);
  flog(`DB agora: ${final} (era ${count}, +${(final ?? 0) - (count ?? 0)})`);
}

main().catch((e) => { console.error("FATAL:", e); process.exit(1); });
