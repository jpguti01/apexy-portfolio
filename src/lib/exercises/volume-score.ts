interface ExerciseRow {
  library_id: string | null;
  sets: number;
}

interface LibraryRow {
  id: string;
  primary_muscles: string[] | null;
  secondary_muscles: string[] | null;
}

export interface MuscleVolume {
  sets: number;   // raw sum (ignora primary/secondary)
  score: number;  // weighted (primary 1.0, secondary 0.5)
}

export function computeMuscleVolumeScores(
  exercises: ExerciseRow[],
  library: LibraryRow[]
): Record<string, MuscleVolume> {
  const libMap = new Map<string, LibraryRow>();
  for (const l of library) libMap.set(l.id, l);

  const out: Record<string, MuscleVolume> = {};
  for (const ex of exercises) {
    if (!ex.library_id) continue;
    const lib = libMap.get(ex.library_id);
    if (!lib) continue;
    const sets = Number.isFinite(ex.sets) ? Math.max(0, ex.sets) : 0;
    if (sets === 0) {
      // still register the muscle key with {sets:0, score:0} so callers can chart it consistently
      for (const m of lib.primary_muscles ?? []) {
        if (!out[m]) out[m] = { sets: 0, score: 0 };
      }
      for (const m of lib.secondary_muscles ?? []) {
        if (!out[m]) out[m] = { sets: 0, score: 0 };
      }
      continue;
    }
    for (const m of lib.primary_muscles ?? []) {
      if (!out[m]) out[m] = { sets: 0, score: 0 };
      out[m].sets += sets;
      out[m].score += sets * 1.0;
    }
    for (const m of lib.secondary_muscles ?? []) {
      if (!out[m]) out[m] = { sets: 0, score: 0 };
      out[m].sets += sets;
      out[m].score += sets * 0.5;
    }
  }
  return out;
}
