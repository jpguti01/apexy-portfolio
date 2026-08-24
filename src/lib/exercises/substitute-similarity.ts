// Pure similarity scoring between two exercises for substitute suggestion.
// Higher is more similar. Range: 0 to ~3 (movement_pattern=2 + primary_muscles overlap up to 1 + mechanic bonus).

interface ExerciseLike {
  movement_pattern: string | null;
  primary_muscles: string[] | null;
  mechanic: string | null;
}

export function similarityScore(target: ExerciseLike, candidate: ExerciseLike): number {
  if (!target.movement_pattern || !candidate.movement_pattern) return 0;
  if (target.movement_pattern !== candidate.movement_pattern) return 0;

  // Base 2.0 for movement_pattern match (required).
  let score = 2.0;

  // primary_muscles overlap: Jaccard-like.
  const tp = new Set((target.primary_muscles ?? []).filter(Boolean));
  const cp = new Set((candidate.primary_muscles ?? []).filter(Boolean));
  if (tp.size > 0 && cp.size > 0) {
    let intersect = 0;
    for (const m of tp) if (cp.has(m)) intersect++;
    const union = tp.size + cp.size - intersect;
    if (union > 0) score += intersect / union;
  }

  // Same mechanic (composto/isolado) is a small bonus.
  if (target.mechanic && candidate.mechanic && target.mechanic === candidate.mechanic) {
    score += 0.3;
  }

  return score;
}
