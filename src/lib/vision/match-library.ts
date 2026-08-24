// Apex Vision v1 — fuzzy match de items do Claude contra food_library.
//
// Estratégia:
//   1. Normaliza nome (lowercase, sem acentos, sem hífens)
//   2. Tenta match exato → score 1.0
//   3. Tenta substring (input contém library OR library contém input) → score 0.85
//   4. Tenta Levenshtein normalizado → score = 1 - dist/maxLen
//   5. Threshold default 0.5 — abaixo retorna null (item vira "manual")
//
// Library_id resolvido aqui vira content_item_id no schema food_log_items.

export interface FoodLibraryRow {
  id: string;
  /** Nome canônico em pt-BR. */
  name: string;
  /** Macros por 100g (campos exatos do schema food_library). */
  kcal_per_100g: number;
  protein_per_100g: number;
  carb_per_100g: number;
  fat_per_100g: number;
}

export interface MatchResult {
  library_id: string;
  canonical_name: string;
  score: number;
  per_100g: {
    kcal: number;
    protein_g: number;
    carb_g: number;
    fat_g: number;
  };
}

/** Normaliza texto pra comparação fuzzy. */
export function normalize(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "") // remove acentos
    .replace(/[^a-z0-9\s]/g, " ")    // mantém só alfanumérico + espaço
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Distância de Levenshtein (edição mínima).
 * Implementação clara com matriz 2D (n*m). Strings de food names são
 * curtas (<50 chars), então não precisamos otimizar memória.
 */
export function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;

  const m = a.length;
  const n = b.length;
  const dp: number[][] = [];
  for (let i = 0; i <= m; i++) dp.push(new Array(n + 1).fill(0));

  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,        // deletion
        dp[i][j - 1] + 1,        // insertion
        dp[i - 1][j - 1] + cost, // substitution
      );
    }
  }

  return dp[m][n];
}

/** Score 0-1 baseado em Levenshtein normalizado. */
export function similarityScore(a: string, b: string): number {
  const na = normalize(a);
  const nb = normalize(b);
  if (na === nb) return 1.0;
  if (!na || !nb) return 0;

  // Substring match (em qualquer direção) — bonus alto
  if (na.includes(nb) || nb.includes(na)) {
    // Quanto mais próximos em comprimento, melhor o score
    const ratio = Math.min(na.length, nb.length) / Math.max(na.length, nb.length);
    return 0.7 + 0.2 * ratio; // 0.7-0.9
  }

  const dist = levenshtein(na, nb);
  const maxLen = Math.max(na.length, nb.length);
  return Math.max(0, 1 - dist / maxLen);
}

export interface MatchOpts {
  /** Score mínimo pra retornar match. Default 0.5. */
  threshold?: number;
}

/**
 * Encontra o melhor match em food_library pra um item detectado.
 * Retorna null se nenhum cruza threshold.
 */
export function matchFoodLibrary(
  itemName: string,
  library: readonly FoodLibraryRow[],
  opts?: MatchOpts,
): MatchResult | null {
  const threshold = opts?.threshold ?? 0.5;
  if (library.length === 0) return null;

  let best: { row: FoodLibraryRow; score: number } | null = null;
  for (const row of library) {
    const score = similarityScore(itemName, row.name);
    if (score >= threshold && (!best || score > best.score)) {
      best = { row, score };
    }
  }

  if (!best) return null;

  return {
    library_id: best.row.id,
    canonical_name: best.row.name,
    score: best.score,
    per_100g: {
      kcal: best.row.kcal_per_100g,
      protein_g: best.row.protein_per_100g,
      carb_g: best.row.carb_per_100g,
      fat_g: best.row.fat_per_100g,
    },
  };
}
