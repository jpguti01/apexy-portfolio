#!/usr/bin/env node
/**
 * Indexa os protocolos clínicos do Apex (src/lib/apex/doctor/knowledge/protocols/*.md)
 * na tabela apex_knowledge_chunks com embeddings OpenAI (text-embedding-3-small).
 *
 * - Idempotente: hash de conteúdo determina re-embed.
 * - Fragmenta cada protocolo em chunks de ~600 tokens com overlap de ~100.
 * - Embeddings via OpenAI text-embedding-3-small (1536 dim, ~$0.02/1M tokens).
 *
 * Uso:
 *   node scripts/index-apex-knowledge.mjs
 *
 * Requisitos no .env.local:
 *   - OPENAI_API_KEY
 *   - SUPABASE_SERVICE_ROLE_KEY
 *   - NEXT_PUBLIC_SUPABASE_URL
 */

import { readFileSync, readdirSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";
import OpenAI from "openai";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");

// Parser .env.local simples — evita dep extra (dotenv).
function loadEnvLocal() {
  const file = path.join(rootDir, ".env.local");
  if (!existsSync(file)) return;
  const raw = readFileSync(file, "utf8");
  for (const line of raw.split(/\r?\n/)) {
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq <= 0) continue;
    const k = line.slice(0, eq).trim();
    let v = line.slice(eq + 1).trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
      v = v.slice(1, -1);
    }
    if (!(k in process.env)) process.env[k] = v;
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

const supabase = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });
const openai = new OpenAI({ apiKey: openaiKey });

const PROTOCOLS_DIR = path.join(rootDir, "src/lib/apex/doctor/knowledge/protocols");

function parseFrontmatter(raw) {
  if (!raw.startsWith("---")) return { meta: {}, body: raw };
  const end = raw.indexOf("\n---", 3);
  if (end === -1) return { meta: {}, body: raw };
  const fmRaw = raw.slice(3, end).trim();
  const body = raw.slice(end + 4).trim();

  const meta = {};
  let currentList = null;
  for (const line of fmRaw.split("\n")) {
    if (/^\s*-\s/.test(line) && currentList) {
      currentList.push(line.replace(/^\s*-\s*/, "").trim().replace(/^["']|["']$/g, ""));
      continue;
    }
    const m = line.match(/^([a-zA-Z_]+):\s*(.*)$/);
    if (!m) continue;
    const [, k, vRaw] = m;
    const v = vRaw.trim();
    if (!v) {
      currentList = [];
      meta[k] = currentList;
      continue;
    }
    currentList = null;
    if (v.startsWith("[") && v.endsWith("]")) {
      meta[k] = v.slice(1, -1).split(",").map((s) => s.trim().replace(/^["']|["']$/g, "")).filter(Boolean);
    } else {
      meta[k] = v.replace(/^["']|["']$/g, "");
    }
  }
  return { meta, body };
}

/**
 * Fragmenta o body em chunks de ~600 tokens (~2400 chars) por H2 (## section).
 * Se uma seção for muito grande, divide adicionalmente em parágrafos.
 * Pequenos demais (< 200 chars) são fundidos com o próximo.
 */
function chunkBody(body) {
  const sections = body.split(/(?=\n## )/g).map((s) => s.trim()).filter(Boolean);

  const targetChars = 2400;
  const minChars = 200;
  const chunks = [];

  for (const section of sections) {
    if (section.length <= targetChars) {
      chunks.push(section);
      continue;
    }
    // Seção grande: divide em parágrafos preservando o cabeçalho na primeira parte
    const headerMatch = section.match(/^(## [^\n]+)\n/);
    const header = headerMatch ? headerMatch[1] : "";
    const body = headerMatch ? section.slice(headerMatch[0].length) : section;
    const paragraphs = body.split(/\n\n+/);
    let current = header ? header + "\n" : "";
    for (const p of paragraphs) {
      if ((current + "\n\n" + p).length > targetChars && current.length > minChars) {
        chunks.push(current.trim());
        current = p;
      } else {
        current = current ? current + "\n\n" + p : p;
      }
    }
    if (current.trim()) chunks.push(current.trim());
  }

  // Funde chunks pequenos com vizinhos
  const merged = [];
  for (const c of chunks) {
    if (merged.length > 0 && c.length < minChars) {
      merged[merged.length - 1] += "\n\n" + c;
    } else {
      merged.push(c);
    }
  }
  return merged;
}

function hashContent(content) {
  return createHash("sha256").update(content).digest("hex").slice(0, 16);
}

async function embedTexts(texts) {
  const result = await openai.embeddings.create({
    model: "text-embedding-3-small",
    input: texts,
  });
  return result.data.map((d) => d.embedding);
}

async function main() {
  const files = readdirSync(PROTOCOLS_DIR).filter((f) => f.endsWith(".md"));
  console.log(`Encontrei ${files.length} protocolos em ${PROTOCOLS_DIR}`);

  let totalChunks = 0;
  let totalEmbedded = 0;

  for (const file of files) {
    const raw = readFileSync(path.join(PROTOCOLS_DIR, file), "utf8");
    const { meta, body } = parseFrontmatter(raw);
    const slug = meta.slug ?? file.replace(/\.md$/, "");
    const title = meta.title ?? slug;
    const category = meta.category ?? "geral";
    const tags = Array.isArray(meta.tags) ? meta.tags : [];
    const level = meta.level ?? "consenso";
    const sources = Array.isArray(meta.sources) ? meta.sources : [];

    const chunks = chunkBody(body);
    console.log(`  ${slug}: ${chunks.length} chunks`);

    // Lê hashes existentes pra detectar mudanças
    const { data: existing } = await supabase
      .from("apex_knowledge_chunks")
      .select("chunk_idx, content_hash")
      .eq("slug", slug);
    const existingHashes = new Map((existing ?? []).map((r) => [r.chunk_idx, r.content_hash]));

    // Mantém citações e metadados sincronizados mesmo quando o texto do chunk
    // não mudou e, portanto, não precisa de um novo embedding.
    if ((existing?.length ?? 0) > 0) {
      const { error: metadataError } = await supabase
        .from("apex_knowledge_chunks")
        .update({ title, category, tags, level, sources })
        .eq("slug", slug);
      if (metadataError) {
        console.error(`    erro ao sincronizar metadados: ${metadataError.message}`);
      }
    }

    const toEmbed = [];
    const toUpsert = [];
    for (let idx = 0; idx < chunks.length; idx++) {
      const content = chunks[idx];
      const hash = hashContent(content);
      const row = {
        slug, chunk_idx: idx, title, category, tags, level, sources,
        content, content_hash: hash,
      };
      if (existingHashes.get(idx) === hash) {
        // Já indexado — pula re-embed
        continue;
      }
      toEmbed.push({ idx, content });
      toUpsert.push(row);
    }

    if (toEmbed.length === 0) {
      console.log(`    sem mudanças — skip`);
      // Limpa chunks órfãos (se o protocolo encolheu)
      if (chunks.length < existing?.length) {
        await supabase.from("apex_knowledge_chunks")
          .delete()
          .eq("slug", slug)
          .gte("chunk_idx", chunks.length);
      }
      continue;
    }

    console.log(`    embeddando ${toEmbed.length} chunks...`);
    const embeddings = await embedTexts(toEmbed.map((c) => c.content));
    for (let i = 0; i < toUpsert.length; i++) {
      toUpsert[i].embedding = embeddings[i];
    }

    const { error } = await supabase
      .from("apex_knowledge_chunks")
      .upsert(toUpsert, { onConflict: "slug,chunk_idx" });

    if (error) {
      console.error(`    erro: ${error.message}`);
      continue;
    }

    // Limpa chunks órfãos (se o protocolo encolheu)
    if (chunks.length < (existing?.length ?? 0)) {
      await supabase.from("apex_knowledge_chunks")
        .delete()
        .eq("slug", slug)
        .gte("chunk_idx", chunks.length);
    }

    totalChunks += chunks.length;
    totalEmbedded += toEmbed.length;
  }

  console.log(`\n✓ Indexação completa: ${totalChunks} chunks totais, ${totalEmbedded} re-embeddados nesta rodada.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
