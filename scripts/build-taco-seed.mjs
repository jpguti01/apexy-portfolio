#!/usr/bin/env node
/**
 * Converte TACO JSON (NEPA/UNICAMP via marcelosanto/tabela_taco) → SQL idempotente
 * pra public.food_library. Output: supabase/migrations/<ts>_food_library_taco_full.sql
 *
 * Idempotência: sentinel checa o último nome inserido. Se já existir, RETURN.
 * Por item: ON CONFLICT por (name + brand IS NULL) seria ideal mas não temos
 * unique key, então usamos NOT EXISTS subquery por linha pra evitar duplicatas.
 */

import { readFileSync, writeFileSync, mkdirSync, unlinkSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(__dirname, "..");
const TACO_JSON = resolve(repoRoot, "scripts/_foodseed_tmp/taco.json");
const OUTPUT = resolve(repoRoot, "supabase/migrations/20260507_001_food_library_taco_full.sql");
const CHUNKS = 3; // Splits output into N chunked migrations to keep each <= ~25KB.

// TACO category → nossa categoria (food-library-manager.tsx CATEGORIES)
const CATEGORY_MAP = {
  "Cereais e derivados": "Carboidratos",
  "Verduras, hortaliças e derivados": "Legumes",
  "Frutas e derivados": "Frutas",
  "Gorduras e óleos": "Gorduras",
  "Pescados e frutos do mar": "Proteínas",
  "Carnes e derivados": "Proteínas",
  "Leite e derivados": "Laticínios",
  "Bebidas (alcoólicas e não alcoólicas)": "Bebidas",
  "Ovos e derivados": "Proteínas",
  "Produtos açucarados": "Outros",
  "Miscelâneas": "Outros",
  "Outros alimentos industrializados": "Outros",
  "Alimentos preparados": "Refeição",
  "Leguminosas e derivados": "Proteínas",
  "Nozes e sementes": "Gorduras",
};

/** Converte "NA" | "Tr" | "" | number → number ou null. */
function num(v, fallback = 0) {
  if (v === null || v === undefined) return fallback;
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string") {
    const t = v.trim();
    if (!t || t === "NA" || t === "Tr") return fallback;
    const n = Number(t);
    return Number.isFinite(n) ? n : fallback;
  }
  return fallback;
}

/** Round pra 1 decimal. */
function r1(n) {
  return Math.round(n * 10) / 10;
}

/** Escape SQL string literal. */
function sql(s) {
  if (s === null || s === undefined) return "NULL";
  return `'${String(s).replace(/'/g, "''")}'`;
}

/** Normaliza nome TACO ("Arroz, integral, cozido" → "Arroz integral cozido"). */
function normalizeName(desc) {
  // Remove vírgulas internas mas preserva o conteúdo
  return desc
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}

const raw = JSON.parse(readFileSync(TACO_JSON, "utf8"));
console.log(`TACO loaded: ${raw.length} items`);

// Dedupe por nome normalizado + categoria (TACO tem variantes "cru" e "cozido" que devem ficar)
const seen = new Set();
const rows = [];

for (const item of raw) {
  const desc = item.description?.trim();
  const cat = item.category?.trim();
  if (!desc || !cat) continue;

  const name = normalizeName(desc);
  const category = CATEGORY_MAP[cat] ?? "Outros";

  // Dedup interno
  const key = name.toLowerCase();
  if (seen.has(key)) continue;
  seen.add(key);

  const protein = r1(num(item.protein_g));
  const fat = r1(num(item.lipid_g));
  const carbs = r1(num(item.carbohydrate_g));
  const fiber = r1(num(item.fiber_g));
  const sodium = Math.round(num(item.sodium_mg));
  // Recalcula kcal a partir de macros (consistência com auto-calc do app)
  const kcal = Math.round(protein * 4 + carbs * 4 + fat * 9);

  rows.push({ name, category, protein, fat, carbs, fiber, sodium, kcal });
}

console.log(`After dedupe: ${rows.length} rows`);

// SQL output — idempotente via sentinel composto.
// Sentinel = primeiro item TACO ("Arroz integral cozido"). Como já existe seed
// antigo com esse nome, usamos sentinel diferente: o último item TACO único.
// Melhor abordagem: NOT EXISTS por linha. Isso permite re-rodar sem dor.

function buildChunk(chunkRows, header) {
  const lines = [];
  lines.push("-- " + header);
  lines.push("-- Gerado por scripts/build-taco-seed.mjs a partir de tabela_taco JSON.");
  lines.push("-- Idempotente: INSERT SELECT FROM VALUES com WHERE NOT EXISTS por (lower(name) + brand IS NULL).");
  lines.push("-- Calorias recalculadas como P*4 + C*4 + L*9 pra consistência com auto-calc do app.");
  lines.push("");
  lines.push("INSERT INTO public.food_library");
  lines.push("  (name, brand, category, unit, ref_qty, ref_weight_g, protein_g, fat_g, carbs_g, fiber_g, sodium_mg, calories, is_public, required_tier, doctor_id)");
  lines.push("SELECT v.name, v.brand, v.category, v.unit, v.ref_qty, v.ref_weight_g, v.protein_g, v.fat_g, v.carbs_g, v.fiber_g, v.sodium_mg, v.calories, v.is_public, v.required_tier, v.doctor_id");
  lines.push("FROM (VALUES");

  const valueRows = chunkRows.map((r) => {
    const cols = [
      sql(r.name), "NULL", sql(r.category), "'g'",
      "100", "100",
      String(r.protein), String(r.fat), String(r.carbs),
      String(r.fiber), String(r.sodium), String(r.kcal),
      "true", "'free'", "NULL::uuid",
    ].join(", ");
    return `  (${cols})`;
  });

  lines.push(valueRows.join(",\n"));
  lines.push(") AS v(name, brand, category, unit, ref_qty, ref_weight_g, protein_g, fat_g, carbs_g, fiber_g, sodium_mg, calories, is_public, required_tier, doctor_id)");
  lines.push("WHERE NOT EXISTS (");
  lines.push("  SELECT 1 FROM public.food_library f");
  lines.push("  WHERE lower(f.name) = lower(v.name) AND f.brand IS NULL");
  lines.push(");");
  lines.push("");
  return lines.join("\n");
}

mkdirSync(dirname(OUTPUT), { recursive: true });

const chunkSize = Math.ceil(rows.length / CHUNKS);
for (let i = 0; i < CHUNKS; i++) {
  const start = i * chunkSize;
  const end = Math.min(start + chunkSize, rows.length);
  const chunkRows = rows.slice(start, end);
  if (chunkRows.length === 0) continue;
  const idx = String(i + 1).padStart(2, "0");
  const path = OUTPUT.replace(".sql", `_part${idx}.sql`);
  writeFileSync(
    path,
    buildChunk(chunkRows, `food_library — TACO parte ${i + 1}/${CHUNKS} (NEPA/UNICAMP)`),
    "utf8",
  );
  console.log(`Wrote ${path} (${chunkRows.length} rows)`);
}

// Remove o arquivo monolítico antigo se existir
try { unlinkSync(OUTPUT); } catch {}
