import { readFileSync } from "node:fs";
import Papa from "papaparse";

const ALLOWED_MOVEMENT = new Set(["push", "pull", "squat", "hinge", "lunge", "carry", "rotation", "core"]);
const ALLOWED_MECHANIC = new Set(["composto", "isolado"]);
const ALLOWED_FORCE = new Set(["push", "pull", "static"]);
const ALLOWED_DIFFICULTY = new Set(["iniciante", "intermediario", "avancado"]);
const ALLOWED_PLANE = new Set(["sagital", "frontal", "transversal"]);
const ALLOWED_TIER = new Set(["free", "pro", "master"]);

const ARRAY_COLS = new Set([
  "primary_muscles", "secondary_muscles", "execution_steps",
  "common_mistakes", "contraindications", "search_aliases", "tags",
]);
const INT_COLS = new Set(["default_sets", "default_rest_seconds"]);
const BOOL_COLS = new Set(["unilateral"]);

function castField(name, raw) {
  if (raw === undefined || raw === null) return null;
  const trimmed = String(raw).trim();
  if (trimmed === "") return ARRAY_COLS.has(name) ? [] : null;

  if (ARRAY_COLS.has(name)) return trimmed.split(";").map((s) => s.trim()).filter(Boolean);
  if (INT_COLS.has(name)) {
    if (!/^-?\d+$/.test(trimmed)) return { __invalid: `int "${trimmed}"` };
    return parseInt(trimmed, 10);
  }
  if (BOOL_COLS.has(name)) {
    const lower = trimmed.toLowerCase();
    if (lower === "true") return true;
    if (lower === "false") return false;
    return { __invalid: `boolean "${trimmed}"` };
  }

  return trimmed;
}

export function parseExercisesCsv(path) {
  const text = readFileSync(path, "utf8");
  const stripped = text.replace(/^﻿/, "");
  const parsed = Papa.parse(stripped, {
    delimiter: "|",
    header: true,
    skipEmptyLines: true,
  });
  const errors = parsed.errors.map((e) => `csv parse: ${e.message} (row ${e.row ?? "?"})`);
  const rows = [];
  for (let i = 0; i < parsed.data.length; i++) {
    const raw = parsed.data[i];
    const cast = {};
    for (const [key, value] of Object.entries(raw)) {
      cast[key] = castField(key, value);
    }
    // Surface cast errors (strict int/bool that didn't parse)
    const castErrors = [];
    for (const [key, value] of Object.entries(cast)) {
      if (value && typeof value === "object" && "__invalid" in value) {
        castErrors.push(`field "${key}" has invalid value: ${value.__invalid}`);
        cast[key] = null; // replace sentinel with null for downstream code
      }
    }
    if (castErrors.length > 0) {
      errors.push(...castErrors.map((e) => `row ${i + 2} (${cast.slug ?? "?"}): ${e}`));
    }
    const rowErrors = validateRow(cast);
    if (rowErrors.length > 0) {
      errors.push(...rowErrors.map((e) => `row ${i + 2} (${cast.slug ?? "?"}): ${e}`));
    }
    rows.push(cast);
  }
  // Dedup check: slug must be unique across rows
  const seenSlugs = new Map();
  for (let i = 0; i < rows.length; i++) {
    const slug = rows[i].slug;
    if (!slug || typeof slug !== "string") continue;
    if (seenSlugs.has(slug)) {
      errors.push(`row ${i + 2} (${slug}): duplicate of row ${seenSlugs.get(slug) + 2}`);
    } else {
      seenSlugs.set(slug, i);
    }
  }
  return { rows, errors };
}

export function validateRow(row) {
  const errors = [];
  if (!row.slug || typeof row.slug !== "string" || row.slug.length === 0) {
    errors.push("slug missing or empty");
  } else if (!/^[a-z0-9-]+$/.test(row.slug)) {
    errors.push(`slug "${row.slug}" must be lowercase alphanumeric + hyphens only`);
  }
  if (!row.name || typeof row.name !== "string" || row.name.length === 0) {
    errors.push("name missing or empty");
  }
  if (!row.muscle_group || typeof row.muscle_group !== "string") {
    errors.push("muscle_group missing");
  }
  if (row.movement_pattern && !ALLOWED_MOVEMENT.has(row.movement_pattern)) {
    errors.push(`movement_pattern "${row.movement_pattern}" not in ${[...ALLOWED_MOVEMENT].join("|")}`);
  }
  if (row.mechanic && !ALLOWED_MECHANIC.has(row.mechanic)) {
    errors.push(`mechanic "${row.mechanic}" not in ${[...ALLOWED_MECHANIC].join("|")}`);
  }
  if (row.force_type && !ALLOWED_FORCE.has(row.force_type)) {
    errors.push(`force_type "${row.force_type}" not in ${[...ALLOWED_FORCE].join("|")}`);
  }
  if (row.difficulty && !ALLOWED_DIFFICULTY.has(row.difficulty)) {
    errors.push(`difficulty "${row.difficulty}" not in ${[...ALLOWED_DIFFICULTY].join("|")}`);
  }
  if (row.plane_of_motion && !ALLOWED_PLANE.has(row.plane_of_motion)) {
    errors.push(`plane_of_motion "${row.plane_of_motion}" not in ${[...ALLOWED_PLANE].join("|")}`);
  }
  if (row.required_tier && !ALLOWED_TIER.has(row.required_tier)) {
    errors.push(`required_tier "${row.required_tier}" not in ${[...ALLOWED_TIER].join("|")}`);
  }
  return errors;
}
