#!/usr/bin/env node
/**
 * Ingest Open Food Facts (Brasil) → SQL idempotente pra public.food_library
 *
 * - Filtra por countries_tags=brazil, ordena por popularity_key
 * - Mapeia categories_tags OFF → nossas categorias
 * - Filtra qualidade: precisa ter macros válidos (P, C, L) declarados
 * - Dedup contra DB futuro via WHERE NOT EXISTS por barcode (preferido) OU lower(name)+brand
 * - Output: chunks de SQL em supabase/migrations/20260507_004_food_library_off_br_part*.sql
 *
 * Uso:
 *   node scripts/ingest-openfoodfacts-br.mjs --target 1000 --max-pages 50
 *
 * Notas:
 * - OFF API v2 retorna ~100 produtos por página
 * - Sem auth necessária; fair use ~10 req/min é suficiente
 * - User-Agent obrigatório (boa prática + evita rate limit)
 */

import { writeFileSync, mkdirSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(__dirname, "..");

// ---- CLI args ----
const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, cur, i, arr) => {
    if (cur.startsWith("--")) acc.push([cur.slice(2), arr[i + 1]]);
    return acc;
  }, [])
);
const TARGET_NEW = Number(args.target ?? 1000);
const MAX_PAGES = Number(args["max-pages"] ?? 50);
const START_PAGE = Number(args["start-page"] ?? 1);
const OUT_DIR = resolve(repoRoot, "supabase/migrations");
const OUT_PREFIX = "20260507_004_food_library_off_br";
const CHUNK_SIZE = 100;

const USER_AGENT = "Apexy-FoodLibrary/1.0 (https://apexy.com.br; contato@apexy.com.br)";

// ---- Mapping: OFF categories_tags → nossas categorias ----
// OFF tags vêm em formato "en:beverages", "pt:laticinios"
// Lookup é first-match (categorias_tags vem ordenado do mais geral pro específico)
const CATEGORY_MAP = [
  // Bebidas
  { match: ["beverages", "drinks", "waters", "juices", "soft-drinks", "energy-drinks", "teas", "coffees", "alcoholic-beverages"], cat: "Bebidas" },
  // Laticínios
  { match: ["dairies", "dairy", "milks", "yogurts", "cheeses", "butters", "creams", "fermented-milk-products"], cat: "Laticínios" },
  // Proteínas (carnes, peixes, ovos, leguminosas)
  { match: ["meats", "beef", "chicken", "pork", "poultry", "fishes", "seafood", "eggs", "legumes", "tofu", "sausages", "ham", "cold-cuts", "charcuteries"], cat: "Proteínas" },
  // Frutas
  { match: ["fruits", "fresh-fruits", "frozen-fruits", "dried-fruits"], cat: "Frutas" },
  // Legumes / vegetais
  { match: ["vegetables", "fresh-vegetables", "salads", "leafy-vegetables", "root-vegetables"], cat: "Legumes" },
  // Carboidratos
  { match: ["cereals-and-potatoes", "cereals", "breads", "pastas", "rice", "pasta", "biscuits", "crackers", "breakfast-cereals", "potatoes"], cat: "Carboidratos" },
  // Gorduras
  { match: ["fats", "oils", "vegetable-fats", "nuts", "seeds", "olive-oils"], cat: "Gorduras" },
  // Suplementos
  { match: ["dietary-supplements", "sports-nutrition", "protein-shakes", "protein-bars"], cat: "Suplementos" },
  // Refeição
  { match: ["meals", "prepared-meals", "ready-meals", "frozen-meals", "pizzas", "soups", "sandwiches"], cat: "Refeição" },
  // Outros — snacks doces, chocolates, sobremesas, condimentos
  { match: ["snacks", "sweet-snacks", "salty-snacks", "desserts", "chocolates", "candies", "sweets", "ice-creams", "condiments", "sauces", "spreads", "honeys", "sugars", "spices"], cat: "Outros" },
];

function mapCategory(categoriesTags) {
  if (!Array.isArray(categoriesTags)) return null;
  // Normaliza tags pra slug sem prefixo de idioma
  const slugs = categoriesTags.map((t) => String(t).split(":").pop().toLowerCase());
  // Procura match — testa cada slug contra cada regra
  for (const slug of slugs) {
    for (const { match, cat } of CATEGORY_MAP) {
      if (match.includes(slug)) return cat;
    }
  }
  return null; // sem match → descartar
}

function num(v) {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function r1(n) { return Math.round(n * 10) / 10; }

function sql(s) {
  if (s === null || s === undefined) return "NULL";
  return `'${String(s).replace(/'/g, "''").replace(/\\/g, "\\\\")}'`;
}

function normalizeName(s) {
  if (!s) return null;
  return String(s)
    .replace(/\s+/g, " ")
    .replace(/['"\\]/g, "")
    .trim()
    .slice(0, 200); // safety
}

function pickBrand(brands) {
  if (!brands) return null;
  const first = String(brands).split(",")[0]?.trim();
  if (!first || first.length < 2) return null;
  // Capitaliza primeira letra (OFF muitas vezes lowercase)
  return first.charAt(0).toUpperCase() + first.slice(1);
}

// ---- Quality gate ----
function isQualityProduct(p) {
  const n = p.nutriments || {};
  const protein = num(n.proteins_100g);
  const carbs = num(n.carbohydrates_100g);
  const fat = num(n.fat_100g);
  const kcal = num(n["energy-kcal_100g"]);

  // Precisa ter ao menos os 3 macros principais
  if (protein === null || carbs === null || fat === null) return false;
  // Macros precisam ser plausíveis (não negativos, não absurdos)
  if (protein < 0 || protein > 100) return false;
  if (carbs < 0 || carbs > 100) return false;
  if (fat < 0 || fat > 100) return false;
  // Soma de macros precisa ser plausível (raramente >100g/100g)
  if (protein + carbs + fat > 105) return false;
  // kcal deve existir e ser consistente (P*4 + C*4 + L*9 com tolerância)
  const expected = protein * 4 + carbs * 4 + fat * 9;
  if (kcal !== null && Math.abs(kcal - expected) > expected * 0.4 + 50) return false;

  // Nome decente
  const name = normalizeName(p.product_name);
  if (!name || name.length < 3) return false;
  // Filtra nomes obviamente ruins
  if (/^untitled|^test |^produto sem|^---|^\.\.\.$/i.test(name)) return false;

  return true;
}

// ---- Fetch OFF page ----
async function fetchPage(page) {
  const fields = [
    "code", "product_name", "brands", "categories_tags",
    "nutriments", "image_front_small_url", "image_front_url",
    "popularity_key", "countries_tags", "quantity",
  ].join(",");
  const url = new URL("https://world.openfoodfacts.org/api/v2/search");
  url.searchParams.set("countries_tags", "brazil");
  url.searchParams.set("sort_by", "popularity_key");
  url.searchParams.set("fields", fields);
  url.searchParams.set("page_size", "100");
  url.searchParams.set("page", String(page));

  const r = await fetch(url, { headers: { "User-Agent": USER_AGENT } });
  if (!r.ok) throw new Error(`OFF page ${page}: HTTP ${r.status}`);
  return r.json();
}

// ---- Main ingest ----
async function main() {
  console.log(`Target: ${TARGET_NEW} new items, max ${MAX_PAGES} pages`);

  const collected = [];
  const seenBarcodes = new Set();
  const seenNameBrand = new Set();

  for (let page = START_PAGE; page < START_PAGE + MAX_PAGES; page++) {
    try {
      const data = await fetchPage(page);
      const products = data.products || [];
      if (products.length === 0) break;

      let pageKept = 0;
      for (const p of products) {
        if (collected.length >= TARGET_NEW) break;

        if (!isQualityProduct(p)) continue;

        const name = normalizeName(p.product_name);
        const brand = pickBrand(p.brands);
        const category = mapCategory(p.categories_tags);
        if (!category) continue; // sem categoria mapeável → skip

        const barcode = p.code ? String(p.code).trim() : null;
        const dedupKey = barcode || `${name?.toLowerCase()}|${(brand ?? "").toLowerCase()}`;
        if (barcode && seenBarcodes.has(barcode)) continue;
        if (seenNameBrand.has(dedupKey)) continue;

        // OFF tem URLs grandes; image_front_small_url é ~100x100, OK pra row
        const imageUrl = p.image_front_small_url || p.image_front_url || null;

        const n = p.nutriments || {};
        const protein = r1(num(n.proteins_100g) ?? 0);
        const carbs = r1(num(n.carbohydrates_100g) ?? 0);
        const fat = r1(num(n.fat_100g) ?? 0);
        const fiber = r1(num(n.fiber_100g) ?? 0);
        const sodium = Math.round((num(n.sodium_100g) ?? 0) * 1000); // OFF dá em g, queremos mg
        const kcal = num(n["energy-kcal_100g"]);
        // Recalcula kcal a partir dos macros pra consistência
        const calories = Math.round(kcal ?? (protein * 4 + carbs * 4 + fat * 9));

        collected.push({
          name, brand, category,
          unit: "g", ref_qty: 100, ref_weight_g: 100,
          protein, fat, carbs, fiber, sodium, calories,
          image_url: imageUrl, barcode,
        });
        if (barcode) seenBarcodes.add(barcode);
        seenNameBrand.add(dedupKey);
        pageKept++;
      }

      console.log(`  page ${page}: ${products.length} fetched, +${pageKept} kept (total: ${collected.length})`);
      if (collected.length >= TARGET_NEW) break;

      // Rate limit gentle: ~6 reqs/sec é OK pra fair use
      await new Promise((r) => setTimeout(r, 200));
    } catch (e) {
      console.error(`  page ${page}: ${e.message}`);
      // continua nas próximas páginas
    }
  }

  console.log(`\nTotal collected: ${collected.length}`);
  if (collected.length === 0) {
    console.error("Nada coletado — abortando geração de SQL");
    process.exit(1);
  }

  // ---- Generate SQL chunks ----
  mkdirSync(OUT_DIR, { recursive: true });

  const chunks = [];
  for (let i = 0; i < collected.length; i += CHUNK_SIZE) {
    chunks.push(collected.slice(i, i + CHUNK_SIZE));
  }

  for (let i = 0; i < chunks.length; i++) {
    const idx = String(i + 1).padStart(2, "0");
    const path = resolve(OUT_DIR, `${OUT_PREFIX}_part${idx}.sql`);
    const lines = [];
    lines.push(`-- food_library — Open Food Facts BR parte ${i + 1}/${chunks.length}`);
    lines.push("-- Gerado por scripts/ingest-openfoodfacts-br.mjs");
    lines.push("-- Idempotente: WHERE NOT EXISTS por barcode (preferido) ou lower(name)+brand");
    lines.push("");
    lines.push("INSERT INTO public.food_library");
    lines.push("  (name, brand, category, unit, ref_qty, ref_weight_g, protein_g, fat_g, carbs_g, fiber_g, sodium_mg, calories, is_public, required_tier, doctor_id, image_url, barcode)");
    lines.push("SELECT v.name, v.brand, v.category, v.unit, v.ref_qty, v.ref_weight_g, v.protein_g, v.fat_g, v.carbs_g, v.fiber_g, v.sodium_mg, v.calories, v.is_public, v.required_tier, v.doctor_id, v.image_url, v.barcode");
    lines.push("FROM (VALUES");

    const valueRows = chunks[i].map((r) => {
      // tier: itens sem marca = free; com marca = pro (consistente com curadoria existente)
      const tier = r.brand ? "pro" : "free";
      const cols = [
        sql(r.name), sql(r.brand), sql(r.category), "'g'",
        String(r.ref_qty), String(r.ref_weight_g),
        String(r.protein), String(r.fat), String(r.carbs),
        String(r.fiber), String(r.sodium), String(r.calories),
        "true", `'${tier}'`, "NULL::uuid",
        sql(r.image_url), sql(r.barcode),
      ].join(", ");
      return `  (${cols})`;
    });

    lines.push(valueRows.join(",\n"));
    lines.push(") AS v(name, brand, category, unit, ref_qty, ref_weight_g, protein_g, fat_g, carbs_g, fiber_g, sodium_mg, calories, is_public, required_tier, doctor_id, image_url, barcode)");
    lines.push("WHERE NOT EXISTS (");
    lines.push("  SELECT 1 FROM public.food_library f");
    lines.push("  WHERE (v.barcode IS NOT NULL AND f.barcode = v.barcode)");
    lines.push("     OR (lower(f.name) = lower(v.name) AND lower(coalesce(f.brand, '')) = lower(coalesce(v.brand, '')))");
    lines.push(");");
    lines.push("");

    writeFileSync(path, lines.join("\n"), "utf8");
    console.log(`Wrote ${path} (${chunks[i].length} rows, ~${(JSON.stringify(chunks[i]).length / 1024).toFixed(0)}KB SQL)`);
  }

  console.log(`\n✓ Done. ${chunks.length} SQL part files written to ${OUT_DIR}`);
}

main().catch((e) => {
  console.error("FATAL:", e);
  process.exit(1);
});
