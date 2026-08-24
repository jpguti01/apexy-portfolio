// Bulk generate exercise metadata via Apex AI.
//
// Uso:
//   node --env-file=.env.local scripts/bulk-generate-exercise-metadata.mjs --file names.txt
//   node --env-file=.env.local scripts/bulk-generate-exercise-metadata.mjs --names "supino reto;agachamento livre"
//
// Por default processa em batches de 10 com pausa de 2s entre cada (rate limiting).
// Resultado: rows em exercise_library com ai_review_status='ai_pending' pra revisão
// na UI /admin/exercise-library.
//
// Pré-req: API rodando local (`npm run dev`) E user admin logado (cookie via curl-cookie-jar
// se rodar fora do browser). Modo simples: cole nomes pela UI admin (recomendado).

import { readFileSync } from 'node:fs';

const args = process.argv.slice(2);
const flagFile = args.indexOf('--file');
const flagNames = args.indexOf('--names');
const BATCH_SIZE = 10;
const PAUSE_MS = 2000;

const API_BASE = process.env.APEX_DEV_URL ?? 'http://localhost:3000';

function getNames() {
  if (flagFile !== -1) {
    const filePath = args[flagFile + 1];
    if (!filePath) throw new Error('--file requires a path');
    const content = readFileSync(filePath, 'utf-8');
    return content.split(/\n|;/).map((n) => n.trim()).filter(Boolean);
  }
  if (flagNames !== -1) {
    const raw = args[flagNames + 1];
    if (!raw) throw new Error('--names requires a string');
    return raw.split(/;|\n/).map((n) => n.trim()).filter(Boolean);
  }
  throw new Error('Pass --file <path> OR --names "name1;name2"');
}

async function processBatch(names) {
  const cookie = process.env.APEX_ADMIN_COOKIE;
  if (!cookie) throw new Error('Set APEX_ADMIN_COOKIE env var (copy from browser DevTools)');

  const res = await fetch(`${API_BASE}/api/admin/exercise-library/bulk-generate`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Cookie: cookie,
    },
    body: JSON.stringify({ names }),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`HTTP ${res.status}: ${text}`);
  }
  return res.json();
}

async function main() {
  const allNames = getNames();
  console.log(`📥 Total: ${allNames.length} nomes pra processar`);
  console.log(`📦 Batches de ${BATCH_SIZE}, pausa ${PAUSE_MS}ms entre cada\n`);

  const totals = { created: 0, skipped: 0, failed: 0 };
  for (let i = 0; i < allNames.length; i += BATCH_SIZE) {
    const batch = allNames.slice(i, i + BATCH_SIZE);
    const batchNum = Math.floor(i / BATCH_SIZE) + 1;
    const totalBatches = Math.ceil(allNames.length / BATCH_SIZE);
    console.log(`🔄 Batch ${batchNum}/${totalBatches} (${batch.length} exercícios)...`);
    try {
      const result = await processBatch(batch);
      totals.created += result.created ?? 0;
      totals.skipped += result.skipped_duplicates ?? 0;
      totals.failed += result.failed ?? 0;
      console.log(`   ✅ ${result.created} criados · ⏭ ${result.skipped_duplicates} duplicados · ❌ ${result.failed} falharam`);
    } catch (err) {
      console.error(`   ❌ Batch falhou: ${err.message}`);
      totals.failed += batch.length;
    }
    if (i + BATCH_SIZE < allNames.length) {
      await new Promise((r) => setTimeout(r, PAUSE_MS));
    }
  }

  console.log(`\n🏁 Final: ${totals.created} criados · ${totals.skipped} duplicados · ${totals.failed} falharam`);
  console.log(`👉 Revise em ${API_BASE}/admin/exercise-library`);
}

main().catch((err) => {
  console.error('💥', err.message);
  process.exit(1);
});
