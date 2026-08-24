import type { MuscleGroup } from "../types";

const RAW_ALIASES: Record<string, MuscleGroup> = {
  // chest
  "chest": "chest", "peito": "chest", "peitoral": "chest", "peitorais": "chest",
  "pectorals": "chest", "pec": "chest", "peitoral_maior": "chest",

  // delts
  "shoulders": "side_delts", "ombro": "side_delts", "ombros": "side_delts",
  "deltoid": "side_delts", "deltoide": "side_delts", "deltoides": "side_delts",
  "front_delts": "front_delts", "deltoide_anterior": "front_delts",
  "side_delts": "side_delts", "deltoide_lateral": "side_delts", "deltoide_medio": "side_delts",
  "rear_delts": "rear_delts", "deltoide_posterior": "rear_delts",

  // arms
  "biceps": "biceps", "bíceps": "biceps", "biceps_braquial": "biceps",
  "triceps": "triceps", "tríceps": "triceps", "triceps_braquial": "triceps",
  "forearms": "forearms", "antebraco": "forearms", "antebraços": "forearms", "antebraço": "forearms",

  // core
  "abs": "abs", "abdomen": "abs", "abdômen": "abs", "abdominal": "abs", "core": "abs",
  "obliques": "obliques", "obliquos": "obliques", "oblíquos": "obliques",

  // back
  "back": "lats", "costas": "lats", "lats": "lats", "dorsais": "lats", "dorsal": "lats",
  "latissimo": "lats", "latíssimo": "lats",
  "traps": "traps", "trapezio": "traps", "trapézio": "traps",
  "lower_back": "lower_back", "lombar": "lower_back", "eretores": "lower_back",

  // legs
  "glutes": "glutes", "gluteo": "glutes", "glúteo": "glutes", "gluteos": "glutes", "glúteos": "glutes",
  "quads": "quads", "quadriceps": "quads", "quadríceps": "quads",
  "hamstrings": "hamstrings", "posterior": "hamstrings", "isquiotibiais": "hamstrings",
  "calves": "calves", "panturrilha": "calves", "panturrilhas": "calves", "gemeos": "calves", "gêmeos": "calves",
};

function normalize(s: string): string {
  return s.toLowerCase().trim().replace(/\s+/g, "_");
}

export function resolveMuscleGroup(raw: string | null | undefined): MuscleGroup | null {
  if (!raw) return null;
  return RAW_ALIASES[normalize(raw)] ?? null;
}

export function resolveMany(raws: readonly string[]): MuscleGroup[] {
  const out = new Set<MuscleGroup>();
  for (const r of raws) {
    const g = resolveMuscleGroup(r);
    if (g) out.add(g);
  }
  return [...out];
}
