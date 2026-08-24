/**
 * Normalização de nomes de alimentos pra fuzzy match.
 * Remove acentos, lowercase, remove pontuação, normaliza espaços.
 */
export function normalizeFoodName(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[,;:.()[\]{}/\\]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Jaccard similarity entre dois sets de tokens.
 * Retorna 0 a 1. Usado como tie-breaker depois do trigram match do Postgres.
 */
export function jaccardSimilarity(a: string, b: string): number {
  const tokensA = new Set(a.split(" ").filter((t) => t.length > 1));
  const tokensB = new Set(b.split(" ").filter((t) => t.length > 1));
  if (tokensA.size === 0 || tokensB.size === 0) return 0;
  const intersection = new Set([...tokensA].filter((t) => tokensB.has(t)));
  const union = new Set([...tokensA, ...tokensB]);
  return intersection.size / union.size;
}
