export type ReviewSort = "recent" | "oldest" | "highest" | "lowest";

const VALID_SORTS = new Set<ReviewSort>(["recent", "oldest", "highest", "lowest"]);

export function parseSortOption(raw: string | undefined): ReviewSort {
  if (raw && VALID_SORTS.has(raw as ReviewSort)) return raw as ReviewSort;
  return "recent";
}

export function parseStarsFilter(raw: string | undefined): number[] {
  if (!raw) return [];
  const seen = new Set<number>();
  for (const part of raw.split(",")) {
    const n = parseInt(part.trim(), 10);
    if (n >= 1 && n <= 5 && !seen.has(n)) seen.add(n);
  }
  return Array.from(seen);
}
