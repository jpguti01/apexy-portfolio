#!/usr/bin/env node
/**
 * Render dos samples de persona do Apex Whisper.
 *
 * 2 providers suportados (ordem de prioridade):
 *
 * 1. ElevenLabs (PREFERIDO, premium, recomendado)
 *    Quando ELEVENLABS_API_KEY está setado no env. Voice IDs vêm do
 *    `voice_id_elevenlabs` de cada persona em src/lib/whisper/personas.ts.
 *    Usa Flash v2 — 75ms latency, custo ~$0.001 por sample (irrelevante
 *    no free tier 10k chars/mes). Render confiável, sem rate limit IP.
 *
 * 2. Microsoft Edge Read Aloud (FALLBACK gratis, sem key)
 *    Quando ELEVENLABS_API_KEY NÃO está setado. Usa @andresaya/edge-tts.
 *    GRATIS mas Microsoft rate-limita endpoint por IP — pode dar
 *    ECONNRESET em vários runs seguidos. Voices: pt-BR-AntonioNeural,
 *    GiovannaNeural, NicolauNeural, ThalitaNeural, FabioNeural.
 *
 * Output: public/whisper/samples/<slug>.mp3
 *
 * Uso:
 *   ELEVENLABS_API_KEY=xxx node scripts/render-whisper-samples.mjs
 *   node scripts/render-whisper-samples.mjs              # Edge TTS fallback
 *   node scripts/render-whisper-samples.mjs --force      # refaz tudo
 *
 * Idempotente: pula MP3s que já existem (>10KB).
 */

import { EdgeTTS } from "@andresaya/edge-tts";
import { writeFile, mkdir, stat } from "node:fs/promises";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, "..");
const OUT_DIR = resolve(ROOT, "public", "whisper", "samples");

// Mirror de src/lib/whisper/personas.ts.
// Mantemos hard-coded aqui pra evitar import TS em script Node.
// rate/pitch: Edge TTS format (%/Hz). ElevenLabs ignora estes.
const PERSONAS = [
  {
    slug: "apex",
    voice_azure: "pt-BR-AntonioNeural",
    voice_elevenlabs: "XB0fDUnXU5powFXDhCwa",
    text: "Próxima série: agachamento. Cinco repetições, oitenta quilos. Foco na execução.",
    rate: "+0%",
    pitch: "+0Hz",
  },
  {
    slug: "carolina",
    voice_azure: "pt-BR-GiovannaNeural",
    voice_elevenlabs: "jsCqWAovK2LkecY7zXl4",
    text: "Bora, próxima série. Tu manda nesse agachamento. Cinco com oitenta, foco e respira.",
    rate: "+10%",
    pitch: "+30Hz",
  },
  {
    slug: "rafael",
    voice_azure: "pt-BR-NicolauNeural",
    voice_elevenlabs: "CYw3kZ02Hs0563khs1Fj",
    text: "Agachamento. Cinco repetições com oitenta. Profundidade até o paralelo. Respira no concêntrico.",
    rate: "-5%",
    pitch: "-20Hz",
  },
  {
    slug: "julia",
    voice_azure: "pt-BR-ThalitaNeural",
    voice_elevenlabs: "oWAxZoHRU5BfLnJL3W7B",
    text: "Próxima série. Respira fundo. Cinco com oitenta, no seu ritmo. Sente cada repetição.",
    rate: "-10%",
    pitch: "+10Hz",
  },
  {
    slug: "caio",
    voice_azure: "pt-BR-FabioNeural",
    voice_elevenlabs: "TX3LPaxmHKxFdv7VOQHJ",
    text: "Vamo que vamo. Agachamento, cinco com oitenta. Tu tá pronto. Faz acontecer.",
    rate: "+15%",
    pitch: "-10Hz",
  },
];

const ELEVEN_KEY = process.env.ELEVENLABS_API_KEY;
const PROVIDER = ELEVEN_KEY ? "elevenlabs" : "edge";

const MAX_RETRIES = 4;
const RETRY_DELAY_MS = 1200;
const BETWEEN_RUNS_MS = 800;

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function renderViaElevenLabs(p) {
  const url = `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(p.voice_elevenlabs)}?output_format=mp3_44100_128`;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "xi-api-key": ELEVEN_KEY,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      text: p.text,
      model_id: "eleven_flash_v2_5",
      voice_settings: {
        stability: 0.5,
        similarity_boost: 0.8,
        style: 0.2,
        use_speaker_boost: true,
      },
    }),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`elevenlabs_${res.status}: ${body.slice(0, 200)}`);
  }
  const buf = await res.arrayBuffer();
  return Buffer.from(buf);
}

async function renderViaEdge(p) {
  const tts = new EdgeTTS();
  await tts.synthesize(p.text, p.voice_azure, {
    rate: p.rate,
    pitch: p.pitch,
    volume: "+0%",
  });
  return await tts.toBuffer();
}

async function renderOne(p) {
  let lastErr = null;
  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      const buffer =
        PROVIDER === "elevenlabs" ? await renderViaElevenLabs(p) : await renderViaEdge(p);
      const out = resolve(OUT_DIR, `${p.slug}.mp3`);
      await writeFile(out, buffer);
      const kb = (buffer.length / 1024).toFixed(1);
      const voice = PROVIDER === "elevenlabs" ? p.voice_elevenlabs : p.voice_azure;
      const tag = attempt > 1 ? ` (try ${attempt})` : "";
      console.log(`  ✓ ${p.slug.padEnd(10)} ${voice.padEnd(28)} ${kb} KB${tag}`);
      return;
    } catch (err) {
      lastErr = err;
      if (attempt < MAX_RETRIES) {
        await sleep(RETRY_DELAY_MS * attempt); // backoff linear
      }
    }
  }
  throw lastErr ?? new Error("unknown_failure");
}

async function ensureDir(path) {
  try {
    await stat(path);
  } catch {
    await mkdir(path, { recursive: true });
  }
}

async function main() {
  console.log("→ Apex Whisper — render samples");
  console.log(`  provider: ${PROVIDER}${PROVIDER === "edge" ? " (sem ELEVENLABS_API_KEY)" : " (premium)"}`);
  console.log(`  out: ${OUT_DIR}\n`);
  await ensureDir(OUT_DIR);

  const force = process.argv.includes("--force");
  const t0 = Date.now();
  let rendered = 0;
  let skipped = 0;
  for (const p of PERSONAS) {
    const out = resolve(OUT_DIR, `${p.slug}.mp3`);
    if (!force) {
      try {
        const st = await stat(out);
        if (st.size > 10000) {
          console.log(`  · ${p.slug.padEnd(10)} já existe (${(st.size / 1024).toFixed(1)} KB) — skip. Use --force pra refazer.`);
          skipped++;
          continue;
        }
      } catch {
        // arquivo não existe — segue pro render
      }
    }
    try {
      await renderOne(p);
      rendered++;
      await sleep(BETWEEN_RUNS_MS); // espaça pedidos pro endpoint MS
    } catch (err) {
      console.error(`  ✗ ${p.slug}: ${err?.message ?? err}`);
      process.exitCode = 1;
    }
  }
  const ms = Date.now() - t0;
  console.log(`\n→ ${rendered} renderizados, ${skipped} pulados em ${ms}ms`);
}

main().catch((err) => {
  console.error("Fatal:", err);
  process.exit(1);
});
