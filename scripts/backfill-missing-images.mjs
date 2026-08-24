#!/usr/bin/env node
/**
 * Backfill image_url pros itens existentes em food_library SEM imagem.
 *
 * Estratégia em cascata:
 *  1. Tem barcode → OFF API direct lookup por barcode
 *  2. Sem barcode mas tem brand → OFF API search por (brand + name)
 *  3. Sem barcode e sem brand (in natura) → Wikimedia Commons API por nome PT
 *  4. Fallback final: deixa NULL (UI usa placeholder de categoria)
 *
 * Idempotente: só processa itens com image_url IS NULL.
 *
 * Uso:
 *   node scripts/backfill-missing-images.mjs                    (todos sem imagem)
 *   node scripts/backfill-missing-images.mjs --limit 100        (só primeiros 100)
 *   node scripts/backfill-missing-images.mjs --source off       (só estratégia 1+2)
 *   node scripts/backfill-missing-images.mjs --source wikimedia (só estratégia 3)
 *   node scripts/backfill-missing-images.mjs --dry-run          (não escreve, só conta hits)
 *
 * Tempo: ~600ms por item. 1.633 itens ≈ 16 minutos.
 * Custo: GRATUITO.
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

const LIMIT = args.limit ? Number(args.limit) : Infinity;
const DRY_RUN = args["dry-run"] === "true";
const SOURCE_FILTER = args.source ?? "all"; // all | off | wikimedia
const THROTTLE_MS = Number(args.delay ?? 600);

const USER_AGENT = "Apexy-FoodLibrary/1.0 (https://apexy.com.br; contato@apexy.com.br)";
const supabase = createClient(url, key, { auth: { persistSession: false } });

console.log(`Source: ${SOURCE_FILTER} | Limit: ${LIMIT === Infinity ? "all" : LIMIT} | Dry-run: ${DRY_RUN}`);

// ---- Helpers ----
async function fetchJson(u, attempts = 3) {
  for (let i = 1; i <= attempts; i++) {
    try {
      const r = await fetch(u, { headers: { "User-Agent": USER_AGENT } });
      if (r.status === 429) {
        console.warn("  429, pausando 30s...");
        await new Promise((res) => setTimeout(res, 30000));
        continue;
      }
      if (!r.ok) return null;
      return await r.json();
    } catch (_e) {
      if (i === attempts) return null;
      await new Promise((res) => setTimeout(res, 1000 * i));
    }
  }
  return null;
}

// ---- Strategy 1: OFF by barcode ----
async function findByBarcode(barcode) {
  const u = `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(barcode)}.json?fields=image_front_url,image_front_small_url`;
  const data = await fetchJson(u);
  if (!data || data.status !== 1 || !data.product) return null;
  return data.product.image_front_small_url || data.product.image_front_url || null;
}

// ---- Strategy 2: OFF by name+brand search ----
async function findByNameBrand(name, brand) {
  const q = brand ? `${brand} ${name}` : name;
  const u = new URL("https://world.openfoodfacts.org/api/v2/search");
  u.searchParams.set("search_terms", q);
  u.searchParams.set("fields", "image_front_small_url,image_front_url,product_name,brands");
  u.searchParams.set("page_size", "5");
  u.searchParams.set("sort_by", "popularity_key");
  const data = await fetchJson(u);
  if (!data || !data.products) return null;
  for (const p of data.products) {
    const img = p.image_front_small_url || p.image_front_url;
    if (img) return img;
  }
  return null;
}

// ---- Strategy 3: Wikimedia Commons by name ----
async function findOnWikimedia(name) {
  // Busca em PT primeiro, fallback EN
  for (const lang of ["pt", "en"]) {
    const u = new URL(`https://${lang}.wikipedia.org/w/api.php`);
    u.searchParams.set("action", "query");
    u.searchParams.set("format", "json");
    u.searchParams.set("origin", "*");
    u.searchParams.set("prop", "pageimages");
    u.searchParams.set("piprop", "thumbnail");
    u.searchParams.set("pithumbsize", "400");
    u.searchParams.set("titles", name);
    u.searchParams.set("redirects", "1");
    const data = await fetchJson(u);
    if (!data?.query?.pages) continue;
    for (const page of Object.values(data.query.pages)) {
      if (page.thumbnail?.source) return page.thumbnail.source;
    }
  }
  return null;
}

// ---- Load items missing image ----
async function loadMissing() {
  console.log("Carregando itens sem imagem...");
  const items = [];
  const SIZE = 1000;
  for (let page = 0; ; page++) {
    const { data, error } = await supabase
      .from("food_library")
      .select("id, name, brand, barcode, category")
      .is("image_url", null)
      .order("id")
      .range(page * SIZE, (page + 1) * SIZE - 1);
    if (error) { console.error(error.message); process.exit(1); }
    if (!data || data.length === 0) break;
    items.push(...data);
    if (data.length < SIZE) break;
  }
  console.log(`  ${items.length} itens sem imagem.`);
  return items;
}

async function updateImage(id, imageUrl, _source) {
  if (DRY_RUN) return true;
  const { error } = await supabase
    .from("food_library")
    .update({ image_url: imageUrl })
    .eq("id", id);
  if (error) {
    console.error(`    ❌ update ${id}: ${error.message}`);
    return false;
  }
  return true;
}

// ---- Main ----
async function main() {
  const items = await loadMissing();
  const targets = items.slice(0, LIMIT);

  const stats = {
    processed: 0,
    hit_barcode: 0,
    hit_name_brand: 0,
    hit_wikimedia: 0,
    miss: 0,
    errors: 0,
  };

  const startedAt = Date.now();

  for (const item of targets) {
    stats.processed++;

    let imageUrl = null;
    let source = null;

    // Strategy 1: barcode
    if ((SOURCE_FILTER === "all" || SOURCE_FILTER === "off") && item.barcode) {
      imageUrl = await findByBarcode(item.barcode);
      if (imageUrl) { source = "barcode"; stats.hit_barcode++; }
    }

    // Strategy 2: name+brand search
    if (!imageUrl && (SOURCE_FILTER === "all" || SOURCE_FILTER === "off") && item.brand) {
      imageUrl = await findByNameBrand(item.name, item.brand);
      if (imageUrl) { source = "name+brand"; stats.hit_name_brand++; }
    }

    // Strategy 3: Wikimedia (in natura sem marca)
    if (!imageUrl && (SOURCE_FILTER === "all" || SOURCE_FILTER === "wikimedia") && !item.brand) {
      imageUrl = await findOnWikimedia(item.name);
      if (imageUrl) { source = "wikimedia"; stats.hit_wikimedia++; }
    }

    if (imageUrl) {
      const ok = await updateImage(item.id, imageUrl, source);
      if (!ok) stats.errors++;
    } else {
      stats.miss++;
    }

    if (stats.processed % 50 === 0) {
      const elapsed = (Date.now() - startedAt) / 1000;
      const rate = stats.processed / elapsed;
      const remaining = (targets.length - stats.processed) / rate;
      const hits = stats.hit_barcode + stats.hit_name_brand + stats.hit_wikimedia;
      console.log(
        `  ${stats.processed}/${targets.length} | ` +
        `hits: ${hits} (${stats.hit_barcode}bar/${stats.hit_name_brand}nb/${stats.hit_wikimedia}wm) | ` +
        `miss: ${stats.miss} | ` +
        `ETA: ${(remaining / 60).toFixed(1)}min`,
      );
    }

    await new Promise((r) => setTimeout(r, THROTTLE_MS));
  }

  console.log("\n" + "=".repeat(60));
  console.log("RESULTADO FINAL");
  console.log("=".repeat(60));
  console.log(`Processados: ${stats.processed}`);
  console.log(`Hits por barcode: ${stats.hit_barcode}`);
  console.log(`Hits por nome+marca: ${stats.hit_name_brand}`);
  console.log(`Hits por Wikimedia: ${stats.hit_wikimedia}`);
  const hits = stats.hit_barcode + stats.hit_name_brand + stats.hit_wikimedia;
  console.log(`Total hits: ${hits} (${((hits / stats.processed) * 100).toFixed(1)}%)`);
  console.log(`Misses: ${stats.miss}`);
  if (stats.errors > 0) console.log(`⚠️  Errors: ${stats.errors}`);
  console.log(`Tempo total: ${((Date.now() - startedAt) / 60000).toFixed(1)}min`);
}

main().catch((e) => { console.error("FATAL:", e); process.exit(1); });
