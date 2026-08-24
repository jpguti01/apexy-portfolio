// Uploads custom/licensed exercise GIFs or short videos to Supabase Storage
// and attaches them to exercise_library rows.
//
// Usage:
//   node scripts/exercises/upload-media-manifest.mjs assets/exercise-media/manifest.json --dry-run
//   node scripts/exercises/upload-media-manifest.mjs assets/exercise-media/manifest.json
//
// Manifest shape:
// [
//   {
//     "slug": "supino-inclinado-com-barra",
//     "file": "assets/exercise-media/supino-inclinado-com-barra.gif",
//     "thumbnail": "assets/exercise-media/supino-inclinado-com-barra.jpg",
//     "source": "own_recording"
//   }
// ]
//
// Use only assets created by Apexy or explicitly licensed for Apexy.
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

const BUCKET = "exercise-assets";
const ALLOWED = new Map([
  [".gif", "image/gif"],
  [".jpg", "image/jpeg"],
  [".jpeg", "image/jpeg"],
  [".png", "image/png"],
  [".webp", "image/webp"],
  [".mp4", "video/mp4"],
  [".mov", "video/quicktime"],
  [".webm", "video/webm"],
]);

function loadEnv() {
  const text = fs.existsSync(".env.local") ? fs.readFileSync(".env.local", "utf8") : "";
  return Object.fromEntries(
    text
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line && !line.startsWith("#") && line.includes("="))
      .map((line) => {
        const index = line.indexOf("=");
        return [line.slice(0, index), line.slice(index + 1).replace(/^"(.*)"$/, "$1")];
      }),
  );
}

function contentTypeFor(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const contentType = ALLOWED.get(ext);
  if (!contentType) throw new Error(`unsupported_file_type:${ext}`);
  return contentType;
}

function assertLocalFile(filePath) {
  const fullPath = path.resolve(filePath);
  const stat = fs.statSync(fullPath);
  if (!stat.isFile()) throw new Error(`not_a_file:${filePath}`);
  return fullPath;
}

function storagePathFor(slug, filePath, content) {
  const ext = path.extname(filePath).toLowerCase();
  const hash = createHash("sha256").update(content).digest("hex").slice(0, 12);
  return `custom/${slug}/${hash}${ext}`;
}

async function uploadFile(supabase, slug, filePath, dryRun) {
  const fullPath = assertLocalFile(filePath);
  const content = fs.readFileSync(fullPath);
  const contentType = contentTypeFor(fullPath);
  const storagePath = storagePathFor(slug, fullPath, content);

  if (dryRun) {
    return {
      publicUrl: `dry-run://${BUCKET}/${storagePath}`,
      storagePath,
      contentType,
      size: content.length,
    };
  }

  const { error } = await supabase.storage.from(BUCKET).upload(storagePath, content, {
    contentType,
    cacheControl: "31536000",
    upsert: true,
  });
  if (error) throw error;

  const { data } = supabase.storage.from(BUCKET).getPublicUrl(storagePath);
  return { publicUrl: data.publicUrl, storagePath, contentType, size: content.length };
}

async function main() {
  const args = process.argv.slice(2);
  const manifestPath = args.find((arg) => !arg.startsWith("--"));
  const dryRun = args.includes("--dry-run");
  if (!manifestPath) {
    console.error("Usage: node scripts/exercises/upload-media-manifest.mjs <manifest.json> [--dry-run]");
    process.exit(1);
  }

  const env = loadEnv();
  const supabaseUrl = env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceRoleKey) {
    console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local");
    process.exit(1);
  }

  const manifest = JSON.parse(fs.readFileSync(path.resolve(manifestPath), "utf8"));
  if (!Array.isArray(manifest)) throw new Error("manifest_must_be_array");

  const supabase = createClient(supabaseUrl, serviceRoleKey, { auth: { persistSession: false } });
  let ok = 0;
  let failed = 0;

  for (const [index, item] of manifest.entries()) {
    try {
      const slug = String(item.slug ?? "").trim();
      const file = String(item.file ?? "").trim();
      const thumbnail = item.thumbnail ? String(item.thumbnail).trim() : null;
      if (!slug || !file) throw new Error(`manifest_row_${index}_missing_slug_or_file`);

      const { data: exercise, error: exerciseError } = await supabase
        .from("exercise_library")
        .select("id, slug, name")
        .eq("slug", slug)
        .maybeSingle();
      if (exerciseError) throw exerciseError;
      if (!exercise) throw new Error(`exercise_not_found:${slug}`);

      const media = await uploadFile(supabase, slug, file, dryRun);
      const thumb = thumbnail ? await uploadFile(supabase, slug, thumbnail, dryRun) : null;
      const isVideo = media.contentType.startsWith("video/");

      const patch = {
        preview_url: media.publicUrl,
        thumbnail_url: thumb?.publicUrl ?? (isVideo ? null : media.publicUrl),
        demo_video_url: isVideo ? media.publicUrl : null,
        media_source: String(item.source ?? "custom"),
        media_review_status: "approved",
        media_review_notes: "Custom/licensed exercise media uploaded by manifest.",
        updated_at: new Date().toISOString(),
      };

      if (!dryRun) {
        const { error: updateError } = await supabase
          .from("exercise_library")
          .update(patch)
          .eq("id", exercise.id);
        if (updateError) throw updateError;
      }

      ok += 1;
      console.log(`${dryRun ? "[dry-run] " : ""}ok ${slug} -> ${media.storagePath}`);
    } catch (error) {
      failed += 1;
      console.error(`fail row ${index}:`, error instanceof Error ? error.message : error);
    }
  }

  console.log(`Done: ${ok} uploaded, ${failed} failed${dryRun ? " (dry-run)" : ""}.`);
  if (failed > 0) process.exitCode = 1;
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
