#!/usr/bin/env node
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { readFileSync, statSync, existsSync, mkdirSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join, resolve } from "node:path";
import { createClient } from "@supabase/supabase-js";
import { parseExercisesCsv } from "./parse-csv.mjs";

const execAsync = promisify(execFile);
const __dirname = dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = resolve(__dirname, "..", "..");

const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");
const renderAll = args.includes("--all");
const slugArg = args.find((a) => a.startsWith("--slug="))?.split("=")[1];

const CSV = join(__dirname, "exercises-catalog.csv");
const BLENDER_BIN = process.env.BLENDER_BIN ?? "blender";
const CHARACTER_BLEND = join(PROJECT_ROOT, "assets", "blender", "apex-character.blend");
const MIXAMO_DIR = join(PROJECT_ROOT, "assets", "mixamo");
const RENDER_SCRIPT = join(PROJECT_ROOT, "assets", "blender", "render-template.py");
const TMP_DIR = join(PROJECT_ROOT, "tmp");
const BUCKET = "exercise-assets";

const MAX_WEBM_BYTES = 1 * 1024 * 1024; // 1MB
const MAX_GLB_BYTES = 1.5 * 1024 * 1024; // 1.5MB

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_ROLE = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SERVICE_ROLE) {
  console.error("Missing env: NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}

if (!renderAll && !slugArg) {
  console.error("Usage: render-assets.mjs --all | --slug=<slug> [--dry-run]");
  process.exit(1);
}

if (!existsSync(CHARACTER_BLEND)) {
  console.error(`Character blend not found: ${CHARACTER_BLEND}`);
  console.error("See assets/blender/README.md to create it.");
  process.exit(2);
}

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE, {
  auth: { persistSession: false },
});

async function renderOne(row) {
  if (!row.mixamo_animation_id) {
    console.warn(`  ${row.slug}: skipping (no mixamo_animation_id)`);
    return;
  }
  const animationFbx = join(MIXAMO_DIR, `${row.mixamo_animation_id}.fbx`);
  if (!existsSync(animationFbx)) {
    console.warn(`  ${row.slug}: skipping (animation ${row.mixamo_animation_id}.fbx not found)`);
    return;
  }
  const outDir = join(TMP_DIR, row.slug);
  mkdirSync(outDir, { recursive: true });
  const webm = join(outDir, "preview.webm");
  const glb = join(outDir, "model.glb");
  const png = join(outDir, "thumb.png");

  // Idempotency: skip if already uploaded
  const { data: existing } = await supabase
    .from("exercise_library")
    .select("preview_url, model_url")
    .eq("slug", row.slug)
    .maybeSingle();
  if (existing?.preview_url && existing?.model_url) {
    console.log(`  ${row.slug}: already has assets, skipping`);
    return;
  }

  console.log(`  ${row.slug}: rendering...`);
  if (dryRun) {
    console.log(`  [dry] would invoke Blender for ${row.slug}`);
    return;
  }
  try {
    await execAsync(BLENDER_BIN, [
      "--background",
      "--python", RENDER_SCRIPT,
      "--",
      "--character", CHARACTER_BLEND,
      "--animation", animationFbx,
      "--output-webm", webm,
      "--output-glb", glb,
      "--output-png", png,
    ], { timeout: 5 * 60 * 1000 }); // 5 min cap
  } catch (e) {
    console.error(`  ${row.slug}: Blender render failed:`, e.message);
    return;
  }

  // Validate sizes
  const webmStat = statSync(webm);
  const glbStat = statSync(glb);
  if (webmStat.size > MAX_WEBM_BYTES) {
    console.error(`  ${row.slug}: WebM ${webmStat.size} > ${MAX_WEBM_BYTES}, aborting`);
    return;
  }
  if (glbStat.size > MAX_GLB_BYTES) {
    console.error(`  ${row.slug}: GLB ${glbStat.size} > ${MAX_GLB_BYTES}, aborting`);
    return;
  }

  // Upload
  console.log(`  ${row.slug}: uploading...`);
  const uploads = [
    { src: webm, key: `${row.slug}/preview.webm`, mime: "video/webm" },
    { src: glb, key: `${row.slug}/model.glb`, mime: "model/gltf-binary" },
    { src: png, key: `${row.slug}/thumb.png`, mime: "image/png" },
  ];
  for (const u of uploads) {
    const file = readFileSync(u.src);
    const { error } = await supabase.storage
      .from(BUCKET)
      .upload(u.key, file, { upsert: true, contentType: u.mime });
    if (error) {
      console.error(`  ${row.slug}: upload ${u.key} failed:`, error.message);
      return;
    }
  }

  // Construct public URLs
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
      animation_clip: row.mixamo_animation_id || null,
      camera_preset: "three_quarter",
      playback_speed: 1,
      media_source: "blender_avatar",
      media_review_status: "approved",
    })
    .eq("slug", row.slug);
  if (updErr) {
    console.error(`  ${row.slug}: URL update failed:`, updErr.message);
    return;
  }

  console.log(`  ${row.slug}: ✓`);
  // Cleanup tmp dir to save disk
  rmSync(outDir, { recursive: true, force: true });
}

async function main() {
  const { rows, errors } = parseExercisesCsv(CSV);
  if (errors.length > 0) {
    console.error("CSV errors:");
    errors.forEach((e) => console.error("  -", e));
    process.exit(3);
  }
  const targets = renderAll ? rows : rows.filter((r) => r.slug === slugArg);
  if (targets.length === 0) {
    console.error(`No rows matched. slug=${slugArg ?? "--all"}`);
    process.exit(4);
  }
  console.log(`Targeting ${targets.length} rows. Mode: ${dryRun ? "DRY RUN" : "LIVE"}`);
  for (const row of targets) {
    await renderOne(row);
  }
  console.log("Done.");
}

main().catch((e) => {
  console.error("FATAL:", e);
  process.exit(99);
});
