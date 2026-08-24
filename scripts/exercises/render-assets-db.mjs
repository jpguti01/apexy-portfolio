#!/usr/bin/env node
// DB-driven orchestrator do pipeline Blender — substitui o CSV-driven antigo.
// Lê exercise_library direto (fonte de verdade), invoca Blender headless,
// upload pra Supabase Storage, atualiza model_url/preview_url/thumbnail_url.
//
// Usage:
//   node scripts/exercises/render-assets-db.mjs --all
//   node scripts/exercises/render-assets-db.mjs --slug agachamento-livre
//   node scripts/exercises/render-assets-db.mjs --status mixamo_ready --limit 10
//   node scripts/exercises/render-assets-db.mjs --dry-run --all
//
// Idempotente: pula rows com model_url já presente (a menos que --force).

import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { readFileSync, statSync, existsSync, mkdirSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join, resolve } from "node:path";
import { createClient } from "@supabase/supabase-js";

const execAsync = promisify(execFile);
const __dirname = dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = resolve(__dirname, "..", "..");

const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");
const renderAll = args.includes("--all");
const force = args.includes("--force");
function flagValue(name) {
  // Supports both `--name value` and `--name=value`
  const eq = args.find((a) => a.startsWith(`${name}=`));
  if (eq) return eq.split("=").slice(1).join("=");
  const idx = args.indexOf(name);
  if (idx === -1) return undefined;
  const v = args[idx + 1];
  if (!v || v.startsWith("--")) return undefined;
  return v;
}
const slugArg = flagValue("--slug");
const statusArg = flagValue("--status");
const limitArg = parseInt(flagValue("--limit") ?? "0", 10) || Infinity;

const BLENDER_BIN = process.env.BLENDER_BIN ?? "blender";
const CHARACTER_BLEND = join(PROJECT_ROOT, "assets", "blender", "apex-character.blend");
const MIXAMO_DIR = join(PROJECT_ROOT, "assets", "mixamo");
const RENDER_SCRIPT = join(PROJECT_ROOT, "assets", "blender", "render-template.py");
const TMP_DIR = join(PROJECT_ROOT, "tmp");
const BUCKET = "exercise-assets";

const MAX_WEBM_BYTES = 2 * 1024 * 1024;
const MAX_GLB_BYTES = 5 * 1024 * 1024;

// Read .env.local for service role
const env = Object.fromEntries(
  readFileSync(join(PROJECT_ROOT, ".env.local"), "utf8")
    .split(/\r?\n/)
    .filter((l) => l && !l.startsWith("#"))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i), l.slice(i + 1).replace(/^"(.*)"$/, "$1")];
    }),
);

const SUPABASE_URL = env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_ROLE = env.SUPABASE_SERVICE_ROLE_KEY;
if (!SUPABASE_URL || !SERVICE_ROLE) {
  console.error("Missing env: NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local");
  process.exit(1);
}

if (!renderAll && !slugArg && !statusArg) {
  console.error("Usage: render-assets-db.mjs (--all | --slug=<slug> | --status=<animation_status>) [--limit N] [--dry-run] [--force]");
  console.error("animation_status values: mixamo_ready, mixamo_shared, needs_custom, custom_done, unmapped");
  process.exit(1);
}

if (!dryRun && !existsSync(CHARACTER_BLEND)) {
  console.error(`Character blend not found: ${CHARACTER_BLEND}`);
  console.error("See assets/blender/README.md to create it (Mixamo Y-Bot + paleta Apex).");
  process.exit(2);
}

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE, { auth: { persistSession: false } });

async function fetchTargets() {
  let q = supabase
    .from("exercise_library")
    .select("id, slug, name, mixamo_animation_id, animation_status, prop_files, model_url")
    .is("doctor_id", null)
    .not("mixamo_animation_id", "is", null);

  if (slugArg) q = q.eq("slug", slugArg);
  else if (statusArg) q = q.eq("animation_status", statusArg);

  if (!force) q = q.is("model_url", null); // skip those already done

  const { data, error } = await q.limit(Number.isFinite(limitArg) ? limitArg : 1000);
  if (error) {
    console.error("fetch fail:", error);
    process.exit(3);
  }
  return data ?? [];
}

async function markStatus(id, renderStatus, errorMessage = null) {
  await supabase.from("exercise_render_jobs").upsert({
    exercise_id: id,
    status: renderStatus,
    error_message: errorMessage,
  }, { onConflict: "exercise_id" });
}

async function renderOne(row) {
  const animationFbx = row.mixamo_animation_id ? join(MIXAMO_DIR, `${row.mixamo_animation_id}.fbx`) : null;
  const hasAnim = animationFbx && existsSync(animationFbx);
  if (animationFbx && !hasAnim && !process.argv.includes("--allow-static")) {
    console.warn(`  ${row.slug}: SKIP (anim ${row.mixamo_animation_id}.fbx not in ${MIXAMO_DIR}; pass --allow-static pra renderizar T-pose)`);
    await markStatus(row.id, "failed", `Missing FBX: ${row.mixamo_animation_id}.fbx`);
    return;
  }

  const outDir = join(TMP_DIR, row.slug);
  mkdirSync(outDir, { recursive: true });
  const webm = join(outDir, "preview.webm");
  const glb = join(outDir, "model.glb");
  const png = join(outDir, "thumb.png");

  console.log(`  ${row.slug}: rendering (${row.mixamo_animation_id})...`);
  if (dryRun) {
    console.log(`  [dry] would invoke Blender + upload + DB update`);
    return;
  }

  await markStatus(row.id, "rendering");
  const t0 = Date.now();

  try {
    const blenderArgs = [
      "--background",
      "--python", RENDER_SCRIPT,
      "--",
      "--character", CHARACTER_BLEND,
      "--output-webm", webm,
      "--output-glb", glb,
      "--output-png", png,
    ];
    if (hasAnim) {
      blenderArgs.push("--animation", animationFbx);
    }
    await execAsync(BLENDER_BIN, blenderArgs, { timeout: 5 * 60 * 1000 });
  } catch (e) {
    console.error(`  ${row.slug}: Blender FAIL:`, e.message);
    await markStatus(row.id, "failed", `Blender: ${e.message.slice(0, 200)}`);
    return;
  }

  const webmStat = statSync(webm);
  const glbStat = statSync(glb);
  if (webmStat.size > MAX_WEBM_BYTES) {
    console.error(`  ${row.slug}: WebM ${webmStat.size} > ${MAX_WEBM_BYTES}`);
    await markStatus(row.id, "failed", `WebM size ${webmStat.size}`);
    return;
  }
  if (glbStat.size > MAX_GLB_BYTES) {
    console.error(`  ${row.slug}: GLB ${glbStat.size} > ${MAX_GLB_BYTES}`);
    await markStatus(row.id, "failed", `GLB size ${glbStat.size}`);
    return;
  }

  await markStatus(row.id, "uploading");
  const uploads = [
    { src: webm, key: `${row.slug}/preview.webm`, mime: "video/webm" },
    { src: glb, key: `${row.slug}/model.glb`, mime: "model/gltf-binary" },
    { src: png, key: `${row.slug}/thumb.png`, mime: "image/png" },
  ];

  for (const u of uploads) {
    const buf = readFileSync(u.src);
    const { error } = await supabase.storage.from(BUCKET).upload(u.key, buf, { upsert: true, contentType: u.mime });
    if (error) {
      console.error(`  ${row.slug}: upload ${u.key} FAIL:`, error.message);
      await markStatus(row.id, "failed", `Upload: ${error.message}`);
      return;
    }
  }

  const previewUrl = `${SUPABASE_URL}/storage/v1/object/public/${BUCKET}/${row.slug}/preview.webm`;
  const modelUrl = `${SUPABASE_URL}/storage/v1/object/public/${BUCKET}/${row.slug}/model.glb`;
  const thumbnailUrl = `${SUPABASE_URL}/storage/v1/object/public/${BUCKET}/${row.slug}/thumb.png`;

  const { error: updErr } = await supabase
    .from("exercise_library")
    .update({
      preview_url: previewUrl,
      model_url: modelUrl,
      thumbnail_url: thumbnailUrl,
      image_start_url: thumbnailUrl,
      animation_clip: row.mixamo_animation_id ?? null,
      camera_preset: "three_quarter",
      playback_speed: 1,
      media_source: "blender_avatar",
      media_review_status: "approved",
      render_status: "done",
    })
    .eq("id", row.id);
  if (updErr) {
    console.error(`  ${row.slug}: DB update FAIL:`, updErr.message);
    await markStatus(row.id, "failed", `DB update: ${updErr.message}`);
    return;
  }

  const ms = Date.now() - t0;
  await supabase.from("exercise_render_jobs").upsert({
    exercise_id: row.id,
    status: "done",
    render_time_ms: ms,
    output_glb_url: modelUrl,
    output_webm_url: previewUrl,
    output_png_url: thumbnailUrl,
  }, { onConflict: "exercise_id" });

  console.log(`  ${row.slug}: ✓ in ${ms}ms`);
  rmSync(outDir, { recursive: true, force: true });
}

async function main() {
  const targets = await fetchTargets();
  console.log(`Targeting ${targets.length} rows. Mode: ${dryRun ? "DRY RUN" : "LIVE"}`);
  if (targets.length === 0) {
    console.log("Nothing to render.");
    return;
  }

  let ok = 0, failed = 0;
  for (const row of targets) {
    try {
      await renderOne(row);
      ok++;
    } catch (e) {
      console.error(`  ${row.slug}: FATAL:`, e.message);
      failed++;
    }
  }
  console.log(`\n=== Done: ${ok} ok / ${failed} failed ===`);
}

main().catch((e) => { console.error("FATAL:", e); process.exit(99); });
