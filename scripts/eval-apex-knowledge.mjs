#!/usr/bin/env node

import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";
import OpenAI from "openai";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");

function loadEnvLocal() {
  const envPath = path.join(rootDir, ".env.local");
  if (!existsSync(envPath)) return;

  for (const line of readFileSync(envPath, "utf8").split(/\r?\n/)) {
    if (!line || line.startsWith("#")) continue;
    const separator = line.indexOf("=");
    if (separator <= 0) continue;
    const key = line.slice(0, separator).trim();
    let value = line.slice(separator + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    if (!(key in process.env)) process.env[key] = value;
  }
}

loadEnvLocal();

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const openaiKey = process.env.OPENAI_API_KEY;

if (!supabaseUrl || !serviceKey || !openaiKey) {
  console.error("Faltam envs: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, OPENAI_API_KEY");
  process.exit(1);
}

const cases = JSON.parse(
  readFileSync(path.join(__dirname, "apex-knowledge-eval-cases.json"), "utf8"),
);
const supabase = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });
const openai = new OpenAI({ apiKey: openaiKey });

function uniqueSlugs(matches) {
  return [...new Set((matches ?? []).map((match) => match.slug))];
}

async function main() {
  const embeddingResponse = await openai.embeddings.create({
    model: "text-embedding-3-small",
    input: cases.map((testCase) => testCase.query),
  });

  const results = [];
  for (let index = 0; index < cases.length; index += 1) {
    const testCase = cases[index];
    const embedding = embeddingResponse.data[index]?.embedding;
    if (!embedding) throw new Error(`Embedding ausente para ${testCase.id}`);

    const { data, error } = await supabase.rpc("match_apex_knowledge", {
      query_embedding: JSON.stringify(embedding),
      match_threshold: 0.3,
      match_limit: 10,
    });
    if (error) throw error;

    const rankedSlugs = uniqueSlugs(data);
    const rank = rankedSlugs.indexOf(testCase.expected_slug) + 1;
    results.push({
      id: testCase.id,
      locale: testCase.locale,
      expected: testCase.expected_slug,
      top: rankedSlugs[0] ?? "none",
      rank: rank || "miss",
      top1: rank === 1,
      top3: rank > 0 && rank <= 3,
    });
  }

  console.table(results.map(({ id, locale, expected, top, rank }) => ({ id, locale, expected, top, rank })));

  const top1Count = results.filter((result) => result.top1).length;
  const top3Count = results.filter((result) => result.top3).length;
  const top1 = top1Count / results.length;
  const recallAt3 = top3Count / results.length;
  console.log(`Top-1: ${top1Count}/${results.length} (${(top1 * 100).toFixed(1)}%)`);
  console.log(`Recall@3: ${top3Count}/${results.length} (${(recallAt3 * 100).toFixed(1)}%)`);

  if (top1 < 0.8 || recallAt3 < 1) {
    console.error("Falha: mínimo exigido é Top-1 >= 80% e Recall@3 = 100%.");
    process.exit(1);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
