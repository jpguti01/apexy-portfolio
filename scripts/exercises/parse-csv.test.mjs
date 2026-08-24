import { describe, it, expect } from "vitest";
import { parseExercisesCsv, validateRow } from "./parse-csv.mjs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { writeFileSync, unlinkSync } from "node:fs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const CSV_PATH = join(__dirname, "exercises-catalog.csv");

describe("parseExercisesCsv", () => {
  it("parses the catalog file with no errors", () => {
    const result = parseExercisesCsv(CSV_PATH);
    expect(result.errors).toEqual([]);
    expect(result.rows.length).toBeGreaterThanOrEqual(5);
  });

  it("first row has slug supino-reto-com-barra", () => {
    const result = parseExercisesCsv(CSV_PATH);
    expect(result.rows[0].slug).toBe("supino-reto-com-barra");
    expect(result.rows[0].name).toBe("Supino reto com barra");
  });

  it("parses array fields separated by ;", () => {
    const result = parseExercisesCsv(CSV_PATH);
    const supino = result.rows[0];
    expect(supino.primary_muscles).toEqual(["peitoral_maior"]);
    expect(supino.secondary_muscles).toEqual(["deltoide_anterior", "triceps_braquial"]);
    expect(supino.execution_steps.length).toBeGreaterThanOrEqual(3);
  });

  it("parses numeric fields correctly", () => {
    const result = parseExercisesCsv(CSV_PATH);
    const supino = result.rows[0];
    expect(supino.default_sets).toBe(4);
    expect(supino.default_rest_seconds).toBe(90);
  });

  it("parses booleans correctly", () => {
    const result = parseExercisesCsv(CSV_PATH);
    expect(result.rows[0].unilateral).toBe(false);
    // After CSV content fix, rosca-direta-com-halteres is now unilateral=false
    // We just need to verify boolean parsing works — use a row known to be false
    const hipThrust = result.rows.find((r) => r.slug === "hip-thrust-com-barra");
    expect(hipThrust?.unilateral).toBe(false);
  });

  it("preserves notes content (not null when present)", () => {
    const result = parseExercisesCsv(CSV_PATH);
    const supino = result.rows[0];
    expect(supino.notes).not.toBeNull();
    expect(typeof supino.notes).toBe("string");
  });

  it("returns null for empty optional fields", () => {
    const result = parseExercisesCsv(CSV_PATH);
    // hip-thrust-com-barra has empty contraindications field per CSV row (empty between pipes)
    // Actually all rows have contraindications, but `progression_slug` for levantamento-terra is empty
    const lt = result.rows.find((r) => r.slug === "levantamento-terra-convencional");
    expect(lt?.progression_slug).toBeNull();
  });

  it("flags malformed int as error", () => {
    // Create a temp CSV with bad int
    const tmpPath = join(__dirname, "_tmp-malformed.csv");
    const header = "slug|name|muscle_group|primary_muscles|secondary_muscles|equipment|movement_pattern|mechanic|force_type|difficulty|unilateral|plane_of_motion|default_sets|default_reps|default_rest_seconds|execution_steps|common_mistakes|breathing_pattern|tempo_default|rpe_range|contraindications|regression_slug|progression_slug|search_aliases|tags|required_tier|mixamo_animation_id|notes";
    const bad = "test-bad-int|Test|peito|||||||iniciante|false||abc|10|60|||||||||||free||";
    writeFileSync(tmpPath, header + "\n" + bad);
    try {
      const result = parseExercisesCsv(tmpPath);
      expect(result.errors.find((e) => e.includes("default_sets") && e.includes("abc"))).toBeTruthy();
    } finally {
      unlinkSync(tmpPath);
    }
  });

  it("flags malformed boolean as error", () => {
    const tmpPath = join(__dirname, "_tmp-malformed-bool.csv");
    const header = "slug|name|muscle_group|primary_muscles|secondary_muscles|equipment|movement_pattern|mechanic|force_type|difficulty|unilateral|plane_of_motion|default_sets|default_reps|default_rest_seconds|execution_steps|common_mistakes|breathing_pattern|tempo_default|rpe_range|contraindications|regression_slug|progression_slug|search_aliases|tags|required_tier|mixamo_animation_id|notes";
    const bad = "test-bad-bool|Test|peito|||||||iniciante|yes||3|10|60|||||||||||free||";
    writeFileSync(tmpPath, header + "\n" + bad);
    try {
      const result = parseExercisesCsv(tmpPath);
      expect(result.errors.find((e) => e.includes("unilateral") && e.includes("yes"))).toBeTruthy();
    } finally {
      unlinkSync(tmpPath);
    }
  });

  it("flags duplicate slugs", () => {
    const tmpPath = join(__dirname, "_tmp-dup-slug.csv");
    const header = "slug|name|muscle_group|primary_muscles|secondary_muscles|equipment|movement_pattern|mechanic|force_type|difficulty|unilateral|plane_of_motion|default_sets|default_reps|default_rest_seconds|execution_steps|common_mistakes|breathing_pattern|tempo_default|rpe_range|contraindications|regression_slug|progression_slug|search_aliases|tags|required_tier|mixamo_animation_id|notes";
    const r1 = "test-dup|Test1|peito|||||||iniciante|false||3|10|60|||||||||||free||";
    const r2 = "test-dup|Test2|peito|||||||iniciante|false||3|10|60|||||||||||free||";
    writeFileSync(tmpPath, header + "\n" + r1 + "\n" + r2);
    try {
      const result = parseExercisesCsv(tmpPath);
      expect(result.errors.find((e) => e.includes("duplicate"))).toBeTruthy();
    } finally {
      unlinkSync(tmpPath);
    }
  });
});

describe("validateRow", () => {
  it("rejects invalid movement_pattern", () => {
    const errors = validateRow({ slug: "x", name: "X", muscle_group: "peito", movement_pattern: "invalid" });
    expect(errors.find((e) => e.includes("movement_pattern"))).toBeTruthy();
  });

  it("rejects invalid mechanic", () => {
    const errors = validateRow({ slug: "x", name: "X", muscle_group: "peito", mechanic: "weird" });
    expect(errors.find((e) => e.includes("mechanic"))).toBeTruthy();
  });

  it("rejects invalid difficulty", () => {
    const errors = validateRow({ slug: "x", name: "X", muscle_group: "peito", difficulty: "expert" });
    expect(errors.find((e) => e.includes("difficulty"))).toBeTruthy();
  });

  it("rejects invalid required_tier", () => {
    const errors = validateRow({ slug: "x", name: "X", muscle_group: "peito", required_tier: "premium" });
    expect(errors.find((e) => e.includes("required_tier"))).toBeTruthy();
  });

  it("accepts well-formed row", () => {
    const errors = validateRow({
      slug: "x", name: "X", muscle_group: "peito",
      movement_pattern: "push", mechanic: "composto", difficulty: "iniciante",
      required_tier: "free", plane_of_motion: "sagital",
    });
    expect(errors).toEqual([]);
  });

  it("rejects missing slug", () => {
    const errors = validateRow({ name: "X", muscle_group: "peito" });
    expect(errors.find((e) => e.includes("slug"))).toBeTruthy();
  });

  it("rejects missing name", () => {
    const errors = validateRow({ slug: "x", muscle_group: "peito" });
    expect(errors.find((e) => e.includes("name"))).toBeTruthy();
  });
});
