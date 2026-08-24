#!/usr/bin/env node
/**
 * Expande food_library de ~3.5k → ~10k itens via OFF API multi-category.
 *
 * Estratégia:
 *  1. Calcula gap atual (alvo - count atual)
 *  2. Varre múltiplas categorias OFF (BR + categorias específicas pra diversidade)
 *  3. Quality gate RIGOROSO: macros válidos + IMAGEM OBRIGATÓRIA + nome decente
 *  4. Dedup contra DB (barcode preferred, fallback name+brand)
 *  5. Insert direto via service role (sem gerar SQL files gigantes)
 *
 * Diferenças vs ingest-openfoodfacts-br.mjs:
 *  - Multi-category sweep (não só Brazil popularity)
 *  - Imagem OBRIGATÓRIA (sem foto = skip)
 *  - Direct insert (não gera migrations — já temos 3.5k itens, dispensa SQL audit trail)
 *  - Stats finais por categoria
 *
 * Uso:
 *   node scripts/expand-food-library-to-10k.mjs --target 10000 --max-pages 200
 *   node scripts/expand-food-library-to-10k.mjs --dry-run                       (só conta, não insere)
 *   node scripts/expand-food-library-to-10k.mjs --category bebidas              (foca 1 categoria)
 *
 * Requer env: NEXT_PUBLIC_SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY
 *
 * Tempo estimado: ~1.5h pra +6.500 itens (600ms throttle entre OFF requests).
 * Custo: GRATUITO (OFF API é pública, Supabase storage é desprezível pra texto).
 */

import { createClient } from "@supabase/supabase-js";

// ---- Env / CLI ----
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in env");
  process.exit(1);
}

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
const MAX_PAGES_PER_CAT = Number(args["max-pages"] ?? 50);
const PAGE_SIZE = 100;
const THROTTLE_MS = Number(args.delay ?? 600);
const DRY_RUN = args["dry-run"] === "true";
const FOCUS_CATEGORY = args.category ?? null;
const START_FROM = Number(args.from ?? 0); // pula primeiras N estrategias (exauridas)

const USER_AGENT = "Apexy-FoodLibrary/1.0 (https://apexy.com.br; contato@apexy.com.br)";
const supabase = createClient(url, key, { auth: { persistSession: false } });

// ---- Multi-category sweep targets ----
// Cada estratégia visa diversidade — não só popularidade BR global.
// Inclui marcas específicas pra cobrir gaps (Nestlé, Lacta, Bauducco etc).
const SWEEP_STRATEGIES = [
  // BR popularidade geral
  { kind: "country", value: "brazil", label: "BR pop", maxPages: MAX_PAGES_PER_CAT },
  // Categorias específicas BR (preenche gaps temáticos)
  { kind: "category", value: "snacks", label: "Snacks", maxPages: 30 },
  { kind: "category", value: "biscuits-and-cakes", label: "Biscoitos+Bolos", maxPages: 30 },
  { kind: "category", value: "beverages", label: "Bebidas", maxPages: 30 },
  { kind: "category", value: "dairies", label: "Lacticínios", maxPages: 25 },
  { kind: "category", value: "fresh-foods", label: "Frescos", maxPages: 20 },
  { kind: "category", value: "frozen-foods", label: "Congelados", maxPages: 20 },
  { kind: "category", value: "cereals-and-potatoes", label: "Cereais", maxPages: 20 },
  { kind: "category", value: "meats", label: "Carnes", maxPages: 20 },
  { kind: "category", value: "fishes-and-seafood", label: "Pescados", maxPages: 15 },
  { kind: "category", value: "fruits-and-vegetables", label: "Frutas+Vegetais", maxPages: 15 },
  { kind: "category", value: "sweeteners", label: "Adoçantes/Açúcares", maxPages: 10 },
  { kind: "category", value: "fats-and-sauces", label: "Gorduras/Molhos", maxPages: 15 },
  { kind: "category", value: "breakfast-cereals", label: "Cereais matinais", maxPages: 10 },
  { kind: "category", value: "dietary-supplements", label: "Suplementos", maxPages: 10 },
  // Marcas BR populares (cobertura específica)
  { kind: "brand", value: "nestle", label: "Nestlé", maxPages: 15 },
  { kind: "brand", value: "lacta", label: "Lacta", maxPages: 8 },
  { kind: "brand", value: "bauducco", label: "Bauducco", maxPages: 8 },
  { kind: "brand", value: "marilan", label: "Marilan", maxPages: 8 },
  { kind: "brand", value: "wickbold", label: "Wickbold", maxPages: 5 },
  { kind: "brand", value: "danone", label: "Danone", maxPages: 8 },
  { kind: "brand", value: "vigor", label: "Vigor", maxPages: 5 },
  { kind: "brand", value: "perdigao", label: "Perdigão", maxPages: 5 },
  { kind: "brand", value: "sadia", label: "Sadia", maxPages: 8 },
  { kind: "brand", value: "seara", label: "Seara", maxPages: 5 },
  { kind: "brand", value: "garoto", label: "Garoto", maxPages: 5 },
  // Onda 2: marcas BR adicionais (popularidade média, devem render bem na 2a passagem)
  { kind: "brand", value: "camil", label: "Camil", maxPages: 5 },
  { kind: "brand", value: "marata", label: "Maratá", maxPages: 5 },
  { kind: "brand", value: "tirol", label: "Tirol", maxPages: 4 },
  { kind: "brand", value: "tirolez", label: "Tirolez", maxPages: 4 },
  { kind: "brand", value: "itambe", label: "Itambé", maxPages: 5 },
  { kind: "brand", value: "parmalat", label: "Parmalat", maxPages: 5 },
  { kind: "brand", value: "piracanjuba", label: "Piracanjuba", maxPages: 4 },
  { kind: "brand", value: "italac", label: "Italac", maxPages: 4 },
  { kind: "brand", value: "ades", label: "Ades", maxPages: 4 },
  { kind: "brand", value: "tang", label: "Tang", maxPages: 4 },
  { kind: "brand", value: "fini", label: "Fini", maxPages: 4 },
  { kind: "brand", value: "vitao", label: "Vitão", maxPages: 4 },
  { kind: "brand", value: "jasmine", label: "Jasmine", maxPages: 4 },
  { kind: "brand", value: "qualy", label: "Qualy", maxPages: 4 },
  { kind: "brand", value: "knorr", label: "Knorr", maxPages: 5 },
  { kind: "brand", value: "maggi", label: "Maggi", maxPages: 5 },
  { kind: "brand", value: "heinz", label: "Heinz", maxPages: 5 },
  { kind: "brand", value: "hellmann-s", label: "Hellmann's", maxPages: 4 },
  { kind: "brand", value: "yopro", label: "Yopro", maxPages: 4 },
  { kind: "brand", value: "whey-protein", label: "WheyProtein (genérico)", maxPages: 5 },
  { kind: "brand", value: "kellogg-s", label: "Kellogg's", maxPages: 5 },
  { kind: "brand", value: "nesfit", label: "Nesfit", maxPages: 4 },
  { kind: "brand", value: "trakinas", label: "Trakinas", maxPages: 3 },
  { kind: "brand", value: "kibon", label: "Kibon", maxPages: 4 },
  // Categorias adicionais
  { kind: "category", value: "plant-based-foods", label: "Plant-based", maxPages: 15 },
  { kind: "category", value: "candies", label: "Doces/Balas", maxPages: 10 },
  { kind: "category", value: "chocolates", label: "Chocolates", maxPages: 15 },
  { kind: "category", value: "yogurts", label: "Iogurtes", maxPages: 10 },
  { kind: "category", value: "cheeses", label: "Queijos", maxPages: 10 },
  { kind: "category", value: "ice-creams", label: "Sorvetes", maxPages: 10 },
  { kind: "category", value: "fruit-juices", label: "Sucos de fruta", maxPages: 10 },
  { kind: "category", value: "carbonated-drinks", label: "Refrigerantes", maxPages: 8 },
  { kind: "category", value: "energy-drinks", label: "Energéticos", maxPages: 5 },
  { kind: "category", value: "sandwich-spreads", label: "Recheios/Pastas", maxPages: 5 },
  { kind: "category", value: "nuts", label: "Castanhas/Nozes", maxPages: 8 },
  { kind: "category", value: "rice", label: "Arroz", maxPages: 5 },
  { kind: "category", value: "pasta", label: "Massas", maxPages: 8 },
  { kind: "category", value: "olive-oils", label: "Azeites", maxPages: 5 },
  { kind: "category", value: "vinegars", label: "Vinagres", maxPages: 4 },
  { kind: "category", value: "spices", label: "Temperos", maxPages: 6 },
  { kind: "category", value: "fermented-foods", label: "Fermentados", maxPages: 5 },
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

function mapCategory(categoriesTags) {
  if (!Array.isArray(categoriesTags)) return null;
  const slugs = categoriesTags.map((t) => String(t).split(":").pop().toLowerCase());
  for (const slug of slugs) {
    for (const { match, cat } of CATEGORY_MAP) {
      if (match.includes(slug)) return cat;
    }
  }
  return null;
}

function num(v) {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}
function r1(n) { return Math.round(n * 10) / 10; }

function normalizeName(s) {
  if (!s) return null;
  let out = String(s);
  // Decode HTML entities comuns que OFF retorna ocasionalmente (&quot; &amp; etc)
  out = out
    .replace(/&quot;/g, '"')
    .replace(/&apos;|&#39;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ");
  // Remove chars invisíveis (zero-width space, joiner, BOM)
  out = out.replace(/[​-‍﻿]/g, "");
  // Normaliza espaços e tira ALL CAPS (>=8 chars maiúsculos sem nenhum minúsculo = Title Case)
  out = out.replace(/\s+/g, " ").trim();
  if (out.length >= 8 && /^[A-Z\s]+$/.test(out)) {
    out = out.toLowerCase().replace(/\b(\w)/g, (m) => m.toUpperCase());
  }
  return out.slice(0, 200);
}

function pickBrand(brands) {
  if (!brands) return null;
  const first = String(brands).split(",")[0]?.trim();
  if (!first || first.length < 2) return null;
  return first.charAt(0).toUpperCase() + first.slice(1);
}

/** Quality gate RIGOROSO — requer macros válidos + imagem + nome. */
function isQualityProduct(p) {
  const n = p.nutriments || {};
  const protein = num(n.proteins_100g);
  const carbs = num(n.carbohydrates_100g);
  const fat = num(n.fat_100g);
  const kcal = num(n["energy-kcal_100g"]);

  if (protein === null || carbs === null || fat === null) return false;
  if (protein < 0 || protein > 100) return false;
  if (carbs < 0 || carbs > 100) return false;
  if (fat < 0 || fat > 100) return false;
  if (protein + carbs + fat > 105) return false;

  // Atwater consistency check (tolerância 40%)
  const expected = protein * 4 + carbs * 4 + fat * 9;
  if (kcal !== null && Math.abs(kcal - expected) > expected * 0.4 + 50) return false;

  const name = normalizeName(p.product_name);
  if (!name || name.length < 3) return false;
  if (/^untitled|^test |^produto sem|^---|^\.\.\.$|^xxx/i.test(name)) return false;

  // IMAGEM OBRIGATÓRIA — diferença chave vs script antigo
  const imageUrl = p.image_front_small_url || p.image_front_url;
  if (!imageUrl) return false;

  return true;
}

// Logger via stderr (não bufera em Windows background — stdout bufera muito).
function flog(msg) {
  process.stderr.write(msg + "\n");
}

async function fetchPage(strategy, page) {
  const fields = [
    "code", "product_name", "brands", "categories_tags",
    "nutriments", "image_front_small_url", "image_front_url",
    "popularity_key", "countries_tags", "quantity",
  ].join(",");

  const u = new URL("https://world.openfoodfacts.org/api/v2/search");

  if (strategy.kind === "country") {
    u.searchParams.set("countries_tags", strategy.value);
    u.searchParams.set("sort_by", "popularity_key");
  } else if (strategy.kind === "category") {
    u.searchParams.set("categories_tags", strategy.value);
    u.searchParams.set("countries_tags", "brazil");
    u.searchParams.set("sort_by", "popularity_key");
  } else if (strategy.kind === "brand") {
    u.searchParams.set("brands_tags", strategy.value);
    u.searchParams.set("sort_by", "popularity_key");
  }

  u.searchParams.set("fields", fields);
  u.searchParams.set("page_size", String(PAGE_SIZE));
  u.searchParams.set("page", String(page));

  // Retry com backoff curto (OFF instável). Max 3 tentativas com timeout duro de 15s.
  // CRÍTICO: Node fetch nao tem timeout default — sem AbortController, requests
  // podem pendurar indefinidamente quando OFF nao responde.
  const backoffMs = [1500, 4000, 10000];
  for (let attempt = 0; attempt <= backoffMs.length; attempt++) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);
    try {
      const r = await fetch(u, {
        headers: { "User-Agent": USER_AGENT },
        signal: controller.signal,
      });
      clearTimeout(timeoutId);
      if (r.status === 429) {
        flog("  ⚠️  429 rate limit, pausa 30s");
        await new Promise((res) => setTimeout(res, 30000));
        continue;
      }
      if ((r.status === 503 || r.status === 504) && attempt < backoffMs.length) {
        await new Promise((res) => setTimeout(res, backoffMs[attempt]));
        continue;
      }
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return r.json();
    } catch (e) {
      clearTimeout(timeoutId);
      // AbortError = timeout. Retry como se fosse 503.
      const isTimeout = e.name === "AbortError";
      if (attempt < backoffMs.length) {
        if (isTimeout) flog(`  ⏱ timeout 15s na page ${page}, retry...`);
        await new Promise((res) => setTimeout(res, backoffMs[attempt]));
        continue;
      }
      throw e;
    }
  }
  return null;
}

// ---- Load existing dedup keys ----
async function loadExistingKeys() {
  console.log("Carregando chaves existentes do DB pra dedup...");
  const seenBarcodes = new Set();
  const seenNameBrand = new Set();

  let page = 0;
  const SIZE = 1000;
  for (;;) {
    const { data, error } = await supabase
      .from("food_library")
      .select("barcode, name, brand")
      .order("id")
      .range(page * SIZE, (page + 1) * SIZE - 1);
    if (error) throw error;
    if (!data || data.length === 0) break;
    for (const r of data) {
      if (r.barcode) seenBarcodes.add(String(r.barcode).trim());
      const key = `${(r.name ?? "").toLowerCase().trim()}|${(r.brand ?? "").toLowerCase().trim()}`;
      seenNameBrand.add(key);
    }
    if (data.length < SIZE) break;
    page++;
  }
  console.log(`  ${seenBarcodes.size} barcodes, ${seenNameBrand.size} name+brand keys já no DB`);
  return { seenBarcodes, seenNameBrand };
}

// ---- Insert batch via Supabase ----
async function insertBatch(rows) {
  if (DRY_RUN) return { ok: rows.length, err: 0 };
  const { error, count } = await supabase
    .from("food_library")
    .insert(rows, { count: "exact" });
  if (error) {
    console.error("  ❌ Insert error:", error.message);
    return { ok: 0, err: rows.length };
  }
  return { ok: count ?? rows.length, err: 0 };
}

// ---- Main ----
async function main() {
  console.log("=".repeat(60));
  console.log(`Expand food_library — target ${TARGET} (dry-run: ${DRY_RUN})`);
  console.log("=".repeat(60));

  // Conta atual
  const { count: currentCount } = await supabase
    .from("food_library")
    .select("*", { count: "exact", head: true })
    .eq("is_public", true);

  const gap = TARGET - (currentCount ?? 0);
  console.log(`Atual: ${currentCount} | Alvo: ${TARGET} | Gap: ${gap}`);

  if (gap <= 0) {
    console.log("✓ Já está no alvo ou acima. Nada a fazer.");
    return;
  }

  const { seenBarcodes, seenNameBrand } = await loadExistingKeys();

  const allStrategies = FOCUS_CATEGORY
    ? SWEEP_STRATEGIES.filter((s) => s.value === FOCUS_CATEGORY || s.label.toLowerCase().includes(FOCUS_CATEGORY.toLowerCase()))
    : SWEEP_STRATEGIES;
  const strategies = START_FROM > 0 ? allStrategies.slice(START_FROM) : allStrategies;
  flog(`Total strategies: ${allStrategies.length}, vai rodar a partir do index ${START_FROM} (${strategies.length} restantes)`);

  if (strategies.length === 0) {
    console.error(`Nenhuma estratégia bate com --category=${FOCUS_CATEGORY}`);
    process.exit(1);
  }

  const stats = {
    total_kept: 0,
    total_skip_quality: 0,
    total_skip_dedup: 0,
    total_skip_no_category: 0,
    inserted: 0,
    insert_errors: 0,
    by_category: {},
    by_strategy: {},
  };

  const buffer = [];
  const FLUSH_AT = 100;

  for (const strat of strategies) {
    if (stats.total_kept >= gap) break;
    flog(`\n→ Estratégia: ${strat.label} (kind=${strat.kind}, value=${strat.value}, max ${strat.maxPages} pages)`);
    stats.by_strategy[strat.label] = { kept: 0, fetched: 0 };

    // Smart abort: pula estrategia se rendimento zero por 5 paginas consecutivas
    // ou 3 erros consecutivos (OFF nao tem este segmento indexado).
    let consecutiveZero = 0;
    let consecutiveErrors = 0;

    for (let page = 1; page <= strat.maxPages; page++) {
      if (stats.total_kept >= gap) break;
      if (consecutiveZero >= 5) { flog(`  ⏭  skip — 5 paginas zero seguidas`); break; }
      if (consecutiveErrors >= 3) { flog(`  ⏭  skip — 3 erros seguidos`); break; }

      let data;
      try {
        data = await fetchPage(strat, page);
        consecutiveErrors = 0;
      } catch (e) {
        flog(`  page ${page}: ${e.message}`);
        consecutiveErrors++;
        continue;
      }

      if (!data || !data.products) { flog(`  page ${page}: vazio`); break; }
      const products = data.products;
      if (products.length === 0) break;

      stats.by_strategy[strat.label].fetched += products.length;
      let pageKept = 0;

      for (const p of products) {
        if (stats.total_kept >= gap) break;
        if (!isQualityProduct(p)) { stats.total_skip_quality++; continue; }

        const name = normalizeName(p.product_name);
        const brand = pickBrand(p.brands);
        const category = mapCategory(p.categories_tags);
        if (!category) { stats.total_skip_no_category++; continue; }

        const barcode = p.code ? String(p.code).trim() : null;
        if (barcode && seenBarcodes.has(barcode)) { stats.total_skip_dedup++; continue; }
        const nbKey = `${name.toLowerCase()}|${(brand ?? "").toLowerCase()}`;
        if (seenNameBrand.has(nbKey)) { stats.total_skip_dedup++; continue; }

        const n = p.nutriments || {};
        const protein = r1(num(n.proteins_100g) ?? 0);
        const carbs = r1(num(n.carbohydrates_100g) ?? 0);
        const fat = r1(num(n.fat_100g) ?? 0);
        const fiber = r1(num(n.fiber_100g) ?? 0);
        const sodium = Math.round((num(n.sodium_100g) ?? 0) * 1000);
        const kcal = num(n["energy-kcal_100g"]);
        const calories = Math.round(kcal ?? (protein * 4 + carbs * 4 + fat * 9));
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
        seenNameBrand.add(nbKey);
        stats.total_kept++;
        pageKept++;
        stats.by_strategy[strat.label].kept++;
        stats.by_category[category] = (stats.by_category[category] ?? 0) + 1;
      }

      // Track consecutive zero pra smart skip
      if (pageKept === 0) consecutiveZero++; else consecutiveZero = 0;

      // Flush em chunks de 100
      while (buffer.length >= FLUSH_AT) {
        const chunk = buffer.splice(0, FLUSH_AT);
        const { ok, err } = await insertBatch(chunk);
        stats.inserted += ok;
        stats.insert_errors += err;
        flog(`  page ${page}: +${pageKept} kept (total: ${stats.total_kept}/${gap}) [inserted ${ok}]`);
      }

      if (page % 5 === 0) {
        flog(`  ... page ${page}/${strat.maxPages} | running total: ${stats.total_kept}/${gap}`);
      }

      await new Promise((r) => setTimeout(r, THROTTLE_MS));
    }
  }

  // Flush remaining
  if (buffer.length > 0) {
    const { ok, err } = await insertBatch(buffer);
    stats.inserted += ok;
    stats.insert_errors += err;
  }

  console.log("\n" + "=".repeat(60));
  console.log("RESULTADO FINAL");
  console.log("=".repeat(60));
  console.log(`Total mantidos pelo quality gate: ${stats.total_kept}`);
  console.log(`Skips: ${stats.total_skip_quality} quality, ${stats.total_skip_dedup} dedup, ${stats.total_skip_no_category} sem categoria`);
  console.log(`Inseridos no DB: ${stats.inserted}`);
  if (stats.insert_errors > 0) console.log(`⚠️  ${stats.insert_errors} erros de insert`);
  console.log("\nPor categoria:");
  for (const [cat, count] of Object.entries(stats.by_category).sort((a, b) => b[1] - a[1])) {
    console.log(`  ${cat}: ${count}`);
  }
  console.log("\nPor estratégia:");
  for (const [label, s] of Object.entries(stats.by_strategy)) {
    console.log(`  ${label}: ${s.kept} kept / ${s.fetched} fetched (${((s.kept / s.fetched) * 100 || 0).toFixed(0)}%)`);
  }

  // Conta final
  const { count: finalCount } = await supabase
    .from("food_library")
    .select("*", { count: "exact", head: true })
    .eq("is_public", true);
  console.log(`\nDB agora: ${finalCount} itens (era ${currentCount}, +${(finalCount ?? 0) - (currentCount ?? 0)})`);
}

main().catch((e) => { console.error("FATAL:", e); process.exit(1); });
