#!/usr/bin/env node
/**
 * notify-indexnow.mjs — notifica Bing/Yandex sobre TODAS as URLs no
 * sitemap.xml em uma chamada batch.
 *
 * USO:
 *   node scripts/notify-indexnow.mjs                          # produção (apexy.app)
 *   node scripts/notify-indexnow.mjs --base http://localhost:3000  # outro env
 *   node scripts/notify-indexnow.mjs --filter blog            # so URLs com "blog" no path
 *
 * QUANDO RODAR:
 *   - Apos publicar novo blog post (e fazer push pra producao)
 *   - Apos criar SEO landing nova
 *   - Apos mudanca significativa em /sobre, /imprensa, etc
 *   - Periodicamente (ex: semanal) pra freshness signal
 *
 * COMO FUNCIONA:
 *   1. Le o sitemap.xml de apexy.app
 *   2. Extrai todas as URLs
 *   3. Opcionalmente filtra (--filter <string>)
 *   4. POSTa em batch pra /api/indexnow (que repassa pra IndexNow)
 *
 * REQUER:
 *   - INDEXNOW_KEY setado no .env.local (mesmo valor da Vercel)
 *   - Acesso a internet
 *   - Servidor de destino acessivel (apexy.app deve responder)
 */

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

// ─── Detect Vercel build environment ─────────────────────────────────────────
// VERCEL_ENV = 'production' | 'preview' | 'development'
// Quando rodando em Vercel build, so notificar pra production deploys.
// Preview/dev builds nao precisam notificar IndexNow.
const VERCEL_ENV = process.env.VERCEL_ENV;
const IS_VERCEL_BUILD = process.env.VERCEL === "1";

if (IS_VERCEL_BUILD && VERCEL_ENV !== "production") {
  console.log(`⏭  Skip IndexNow notify (VERCEL_ENV=${VERCEL_ENV}, so production triggers)`);
  process.exit(0);
}

// ─── Parse CLI args ──────────────────────────────────────────────────────────

const args = process.argv.slice(2);
const opts = { base: "https://apexy.app", filter: null, bestEffort: false };
for (let i = 0; i < args.length; i++) {
  if (args[i] === "--base" && args[i + 1]) {
    opts.base = args[i + 1].replace(/\/$/, "");
    i++;
  } else if (args[i] === "--filter" && args[i + 1]) {
    opts.filter = args[i + 1];
    i++;
  } else if (args[i] === "--best-effort") {
    opts.bestEffort = true;
  } else if (args[i] === "--help" || args[i] === "-h") {
    console.log(`USO:
  node scripts/notify-indexnow.mjs [--base <url>] [--filter <substring>] [--best-effort]
EXEMPLOS:
  node scripts/notify-indexnow.mjs
  node scripts/notify-indexnow.mjs --filter blog
  node scripts/notify-indexnow.mjs --base http://localhost:3000`);
    process.exit(0);
  }
}

// ─── Le INDEXNOW_KEY do .env.local ───────────────────────────────────────────

function readIndexNowKey() {
  // Tenta env first
  if (process.env.INDEXNOW_KEY) return process.env.INDEXNOW_KEY.trim();

  // Senao, le .env.local manualmente (sem dotenv)
  try {
    const here = dirname(fileURLToPath(import.meta.url));
    const envPath = join(here, "..", ".env.local");
    const env = readFileSync(envPath, "utf8");
    const match = env.match(/^INDEXNOW_KEY=(.+)$/m);
    if (match) return match[1].trim().replace(/^["']|["']$/g, "");
  } catch {
    // ignored
  }

  return null;
}

const INDEXNOW_KEY = readIndexNowKey();
if (!INDEXNOW_KEY) {
  // Em Vercel build sem a env var, e melhor warn + exit 0 (nao quebrar build).
  // Em CLI manual, e erro (developer esqueceu setar).
  if (IS_VERCEL_BUILD) {
    console.warn("⚠️  INDEXNOW_KEY nao setado no build env — skip notify");
    process.exit(0);
  }
  console.error("❌ INDEXNOW_KEY não encontrado. Set no .env.local ou env.");
  process.exit(1);
}

// ─── Fetch sitemap + extrai URLs ─────────────────────────────────────────────

console.log(`📡 Baixando sitemap de ${opts.base}/sitemap.xml...`);
const res = await fetch(`${opts.base}/sitemap.xml`);
if (!res.ok) {
  console.error(`❌ Sitemap respondeu ${res.status}. Abortar.`);
  process.exit(1);
}
const xml = await res.text();

const urls = [];
const locRegex = /<loc>([^<]+)<\/loc>/g;
let match;
while ((match = locRegex.exec(xml)) !== null) {
  const url = match[1].trim().replace(/\s+/g, "");
  if (opts.filter && !url.includes(opts.filter)) continue;
  urls.push(url);
}

console.log(`✓ ${urls.length} URLs encontradas no sitemap${opts.filter ? ` (filtro: "${opts.filter}")` : ""}`);

if (urls.length === 0) {
  console.warn("⚠️  Nenhuma URL pra notificar — verifique o filtro ou o sitemap.");
  process.exit(0);
}

if (urls.length > 50) {
  console.warn(`⚠️  ${urls.length} URLs é muito — IndexNow tem limites diários. Sugiro filtrar.`);
}

// ─── POST pra /api/indexnow ──────────────────────────────────────────────────

console.log(`📤 Notificando IndexNow via ${opts.base}/api/indexnow...`);
const notifyRes = await fetch(`${opts.base}/api/indexnow`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    secret: INDEXNOW_KEY,
    urls,
  }),
});

const result = await notifyRes.json();

if (notifyRes.ok && result.success) {
  console.log(`✅ Notificado com sucesso!`);
  console.log(`   notifiedCount: ${result.notifiedCount}`);
  console.log(`   totalRequested: ${result.totalRequested}`);
  console.log(`   status: ${result.status}`);
  if (result.responseBody) console.log(`   responseBody: ${result.responseBody}`);
  console.log("");
  console.log("   Em minutos: Bing rastreia as URLs.");
  console.log("   Em horas: aparecem em bing.com/search.");
  process.exit(0);
} else {
  if (opts.bestEffort || IS_VERCEL_BUILD) {
    console.warn(`IndexNow notify returned ${notifyRes.status}; continuing because this run is best-effort.`);
    console.warn(JSON.stringify(result, null, 2));
    process.exit(0);
  }
  console.error(`❌ Falhou:`);
  console.error(JSON.stringify(result, null, 2));
  process.exit(1);
}
