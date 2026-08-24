#!/usr/bin/env node
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { createClient } from "@supabase/supabase-js";
import { parseExercisesCsv } from "./parse-csv.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const DEFAULT_CSV = join(__dirname, "exercises-catalog.csv");

const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");
const csvPath = args.find((a) => a.startsWith("--csv="))?.split("=")[1] ?? DEFAULT_CSV;

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_ROLE = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SERVICE_ROLE) {
  console.error("Missing env: NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE, {
  auth: { persistSession: false },
});

async function main() {
  console.log(`Reading: ${csvPath}`);
  const { rows, errors } = parseExercisesCsv(csvPath);
  if (errors.length > 0) {
    console.error("CSV errors:");
    errors.forEach((e) => console.error("  -", e));
    process.exit(2);
  }
  console.log(`Parsed ${rows.length} rows. Mode: ${dryRun ? "DRY RUN" : "WRITE"}`);

  // PASS 1: upsert without regression_of / progression_to (those need UUIDs).
  let upserted = 0;
  for (const row of rows) {
    const payload = {
      slug: row.slug,
      name: row.name,
      muscle_group: row.muscle_group,
      primary_muscles: row.primary_muscles ?? [],
      secondary_muscles: row.secondary_muscles ?? [],
      equipment: row.equipment,
      movement_pattern: row.movement_pattern,
      mechanic: row.mechanic,
      force_type: row.force_type,
      difficulty: row.difficulty,
      unilateral: row.unilateral ?? false,
      plane_of_motion: row.plane_of_motion,
      default_sets: row.default_sets,
      default_reps: row.default_reps,
      default_rest_seconds: row.default_rest_seconds,
      execution_steps: row.execution_steps ?? [],
      common_mistakes: row.common_mistakes ?? [],
      breathing_pattern: row.breathing_pattern,
      tempo_default: row.tempo_default,
      rpe_range: row.rpe_range,
      contraindications: row.contraindications ?? [],
      search_aliases: row.search_aliases ?? [],
      tags: row.tags ?? [],
      required_tier: row.required_tier ?? "free",
      mixamo_animation_id: row.mixamo_animation_id || null,
      animation_clip: row.mixamo_animation_id || null,
      camera_preset: "three_quarter",
      playback_speed: 1,
      media_source: "unknown",
      media_review_status: "needs_review",
      notes: row.notes,
      is_public: true,
      doctor_id: null,
    };
    if (dryRun) {
      console.log(`  [dry] would upsert: ${row.slug}`);
      upserted++;
      continue;
    }
    const { error } = await supabase
      .from("exercise_library")
      .upsert(payload, { onConflict: "slug" });
    if (error) {
      console.error(`upsert ${row.slug} failed:`, error.message);
      process.exit(3);
    }
    upserted++;
    if (upserted % 25 === 0) console.log(`  upserted ${upserted}/${rows.length}`);
  }
  console.log(`Upsert pass complete: ${upserted}/${rows.length}`);

  // PASS 2: resolve regression_slug / progression_slug to UUIDs and update.
  if (dryRun) {
    console.log("[dry] skipping regression/progression resolution");
    return;
  }
  const slugsNeedingFK = rows.filter((r) => r.regression_slug || r.progression_slug);
  if (slugsNeedingFK.length === 0) {
    console.log("No regression/progression links to resolve.");
    return;
  }
  console.log(`Resolving FKs for ${slugsNeedingFK.length} rows...`);

  // Fetch slug → id map
  const allSlugs = new Set();
  for (const r of slugsNeedingFK) {
    allSlugs.add(r.slug);
    if (r.regression_slug) allSlugs.add(r.regression_slug);
    if (r.progression_slug) allSlugs.add(r.progression_slug);
  }
  const { data: idMap, error: idErr } = await supabase
    .from("exercise_library")
    .select("id, slug")
    .in("slug", Array.from(allSlugs));
  if (idErr) {
    console.error("slug→id fetch failed:", idErr.message);
    process.exit(4);
  }
  const slugToId = new Map(idMap.map((r) => [r.slug, r.id]));

  for (const row of slugsNeedingFK) {
    const update = {};
    if (row.regression_slug) {
      const refId = slugToId.get(row.regression_slug);
      if (!refId) {
        console.warn(`  ${row.slug}: regression_slug "${row.regression_slug}" not found, skipping`);
      } else {
        update.regression_of = refId;
      }
    }
    if (row.progression_slug) {
      const refId = slugToId.get(row.progression_slug);
      if (!refId) {
        console.warn(`  ${row.slug}: progression_slug "${row.progression_slug}" not found, skipping`);
      } else {
        update.progression_to = refId;
      }
    }
    if (Object.keys(update).length === 0) continue;
    const { error } = await supabase
      .from("exercise_library")
      .update(update)
      .eq("slug", row.slug);
    if (error) {
      console.error(`  ${row.slug} FK update failed:`, error.message);
    }
  }
  console.log("FK resolution complete.");
}

main().catch((e) => {
  console.error("FATAL:", e);
  process.exit(99);
});
