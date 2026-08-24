#!/usr/bin/env node
/**
 * Stats da food_library — útil pra ver progresso e cobertura.
 *
 * Uso:
 *   node --env-file=.env.local scripts/food-library-stats.mjs
 *   node --env-file=.env.local scripts/food-library-stats.mjs --by-category
 *   node --env-file=.env.local scripts/food-library-stats.mjs --top-brands 20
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

const supabase = createClient(url, key, { auth: { persistSession: false } });

async function totalStats() {
  const { count: total } = await supabase.from("food_library").select("*", { count: "exact", head: true }).eq("is_public", true);
  const { count: comImg } = await supabase.from("food_library").select("*", { count: "exact", head: true }).eq("is_public", true).not("image_url", "is", null);
  const { count: comBarcode } = await supabase.from("food_library").select("*", { count: "exact", head: true }).eq("is_public", true).not("barcode", "is", null);
  const { count: comMarca } = await supabase.from("food_library").select("*", { count: "exact", head: true }).eq("is_public", true).not("brand", "is", null);
  const { count: emQuarentena } = await supabase.from("food_library").select("*", { count: "exact", head: true }).eq("is_public", true).eq("needs_review", true);

  console.log("\n=== food_library — Stats Globais ===");
  console.log(`Total publicos:   ${total}`);
  console.log(`Com imagem:       ${comImg} (${((comImg / total) * 100).toFixed(1)}%)`);
  console.log(`Com barcode:      ${comBarcode} (${((comBarcode / total) * 100).toFixed(1)}%)`);
  console.log(`Com marca:        ${comMarca} (${((comMarca / total) * 100).toFixed(1)}%)`);
  console.log(`Em quarentena:    ${emQuarentena}`);

  return { total, comImg };
}

async function byCategoryStats() {
  // Pega todos os itens (pode pa em chunks)
  const all = [];
  let page = 0;
  const SIZE = 1000;
  for (;;) {
    const { data } = await supabase
      .from("food_library")
      .select("category, image_url")
      .eq("is_public", true)
      .order("id")
      .range(page * SIZE, (page + 1) * SIZE - 1);
    if (!data || data.length === 0) break;
    all.push(...data);
    if (data.length < SIZE) break;
    page++;
  }

  const byCategory = {};
  for (const item of all) {
    const cat = item.category ?? "sem categoria";
    if (!byCategory[cat]) byCategory[cat] = { total: 0, com_img: 0 };
    byCategory[cat].total++;
    if (item.image_url) byCategory[cat].com_img++;
  }

  console.log("\n=== Por Categoria ===");
  console.log("Categoria              Total    ComImg   %Img");
  console.log("-".repeat(50));
  for (const [cat, s] of Object.entries(byCategory).sort((a, b) => b[1].total - a[1].total)) {
    const pct = ((s.com_img / s.total) * 100).toFixed(0);
    console.log(`${cat.padEnd(22)} ${String(s.total).padStart(6)}   ${String(s.com_img).padStart(6)}   ${pct.padStart(3)}%`);
  }
}

async function topBrands(n = 20) {
  const all = [];
  let page = 0;
  const SIZE = 1000;
  for (;;) {
    const { data } = await supabase
      .from("food_library")
      .select("brand")
      .eq("is_public", true)
      .not("brand", "is", null)
      .order("id")
      .range(page * SIZE, (page + 1) * SIZE - 1);
    if (!data || data.length === 0) break;
    all.push(...data);
    if (data.length < SIZE) break;
    page++;
  }

  const byBrand = {};
  for (const item of all) {
    byBrand[item.brand] = (byBrand[item.brand] ?? 0) + 1;
  }
  const sorted = Object.entries(byBrand).sort((a, b) => b[1] - a[1]).slice(0, n);

  console.log(`\n=== Top ${n} Marcas ===`);
  for (const [brand, count] of sorted) {
    console.log(`  ${String(count).padStart(4)}  ${brand}`);
  }
  console.log(`\nTotal marcas distintas: ${Object.keys(byBrand).length}`);
}

async function main() {
  await totalStats();
  if (args["by-category"]) await byCategoryStats();
  if (args["top-brands"]) await topBrands(Number(args["top-brands"]) || 20);
}

main().catch((e) => { console.error("FATAL:", e); process.exit(1); });
