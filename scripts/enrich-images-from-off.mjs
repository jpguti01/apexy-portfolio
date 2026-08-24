#!/usr/bin/env node
/**
 * Enriquece galeria de imagens (image_urls jsonb) e image_url dos itens com barcode.
 *
 * Pra cada barcode no DB, chama https://world.openfoodfacts.org/api/v2/product/{barcode}
 * com fields=selected_images e popula:
 *   - image_url (capa) — se faltar, usa front em 400px
 *   - image_urls jsonb — { front, ingredients, nutrition, packaging } em 400px
 *
 * Idempotente: pula itens que já têm image_urls populado (a menos que --force).
 *
 * Uso:
 *   node scripts/enrich-images-from-off.mjs                (todos sem image_urls)
 *   node scripts/enrich-images-from-off.mjs --limit 100    (só primeiros 100)
 *   node scripts/enrich-images-from-off.mjs --missing-only (só os SEM image_url)
 *   node scripts/enrich-images-from-off.mjs --force        (re-fetch tudo)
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
const MISSING_ONLY = args["missing-only"] === "true";

const USER_AGENT = "Apexy-FoodLibrary/1.0 (https://apexy.com.br; contato@apexy.com.br)";
const supabase = createClient(url, key, { auth: { persistSession: false } });

console.log(`Force: ${FORCE} | MissingOnly: ${MISSING_ONLY} | Limit: ${LIMIT === Infinity ? "all" : LIMIT}`);
console.log("Carregando itens com barcode...");

const PAGE_SIZE = 1000;
const items = [];
for (let page = 0; ; page++) {
  const { data, error } = await supabase
    .from("food_library")
    .select("id, barcode, image_url, image_urls")
    .not("barcode", "is", null)
    .order("id")
    .range(page * PAGE_SIZE, (page + 1) * PAGE_SIZE - 1);
  if (error) { console.error(error.message); process.exit(1); }
  items.push(...data);
  if (data.length < PAGE_SIZE) break;
}
console.log(`${items.length} itens com barcode.`);

let todo;
if (FORCE) todo = items;
else if (MISSING_ONLY) todo = items.filter((i) => !i.image_url);
else todo = items.filter((i) => !i.image_urls);
console.log(`${todo.length} a processar.`);

const targets = todo.slice(0, LIMIT);

/** OFF retorna selected_images com URLs já formatadas. Pegamos pt > en > fr > primeira disponível. */
function pickLang(obj) {
  if (!obj || typeof obj !== "object") return null;
  return obj.pt || obj.en || obj.fr || obj["pt-BR"] || Object.values(obj)[0] || null;
}

/** Converte URL OFF pra 400px (display tier).  Usa replace pattern .NNN.jpg. */
function to400(u) {
  if (!u) return null;
  // OFF URLs: .../front_pt.20.400.jpg ou .../front_pt.20.full.jpg
  // Trocamos qualquer .NNN.jpg ou .full.jpg por .400.jpg
  return u.replace(/\.(?:full|\d+)\.jpg$/i, ".400.jpg");
}

function extractGallery(product) {
  if (!product) return null;
  const sel = product.selected_images;
  if (!sel || typeof sel !== "object") return null;

  const out = {};
  for (const kind of ["front", "ingredients", "nutrition", "packaging"]) {
    const node = sel[kind];
    if (!node) continue;
    // Preferimos display (resolução alta), depois small
    const display = pickLang(node.display);
    const small = pickLang(node.small);
    const u = to400(display) || to400(small);
    if (u) out[kind] = u;
  }
  return Object.keys(out).length > 0 ? out : null;
}

let done = 0, skipped = 0, errored = 0, capUpdated = 0, gallerySize = 0;
const startedAt = Date.now();

async function fetchWithBackoff(apiUrl) {
  for (let attempt = 1; attempt <= 4; attempt++) {
    const r = await fetch(apiUrl, { headers: { "User-Agent": USER_AGENT } });
    if (r.status !== 429) return r;
    const wait = 5000 * attempt; // 5s, 10s, 15s, 20s
    console.log(`    429 — backoff ${wait}ms (tentativa ${attempt}/4)`);
    await new Promise((res) => setTimeout(res, wait));
  }
  return { ok: false, status: 429, json: async () => ({}) };
}

for (const item of targets) {
  const apiUrl = `https://world.openfoodfacts.org/api/v2/product/${item.barcode}.json?fields=selected_images,product_name`;
  try {
    const r = await fetchWithBackoff(apiUrl);
    if (r.status === 429) {
      console.error(`  ${item.barcode}: 429 persistente após backoff — abortando pra preservar quota`);
      break;
    }
    if (!r.ok) {
      errored++;
      if (errored < 10) console.log(`  ${item.barcode}: HTTP ${r.status}`);
      continue;
    }
    const json = await r.json();
    if (json.status !== 1 || !json.product) { skipped++; continue; }

    const gallery = extractGallery(json.product);
    if (!gallery) { skipped++; continue; }

    const update = { image_urls: { ...gallery, source: "openfoodfacts", fetched_at: new Date().toISOString() } };
    // Se item não tem image_url, usa o front da galeria como capa
    if (!item.image_url && gallery.front) {
      update.image_url = gallery.front;
      capUpdated++;
    }

    const { error } = await supabase
      .from("food_library")
      .update(update)
      .eq("id", item.id);
    if (error) { errored++; console.error(`  ${item.barcode}: ${error.message}`); continue; }
    done++;
    gallerySize += Object.keys(gallery).length;
    if (done % 50 === 0) {
      const rate = (done / ((Date.now() - startedAt) / 1000)).toFixed(1);
      const avg = (gallerySize / done).toFixed(1);
      console.log(`  ${done} done (${avg} fotos/item), ${capUpdated} capas novas, ${skipped} skipped, ${errored} errored — ${rate} items/s`);
    }
    await new Promise((r) => setTimeout(r, 1200));
  } catch (e) {
    errored++;
    console.error(`  ${item.barcode}: ${e.message}`);
  }
}

const avg = done > 0 ? (gallerySize / done).toFixed(1) : "0";
console.log(`\n✓ Done. ${done} enriquecidos (~${avg} fotos/item), ${capUpdated} capas novas, ${skipped} skipped, ${errored} errored.`);
