const LOWER_PARTICLES = new Set([
  "da",
  "das",
  "de",
  "di",
  "do",
  "dos",
  "du",
  "e",
]);

function titleCaseToken(token: string, index: number): string {
  const lower = token.toLocaleLowerCase("pt-BR");
  if (index > 0 && LOWER_PARTICLES.has(lower)) return lower;

  return lower.replace(/(^|[-'])\p{L}/gu, (match) => match.toLocaleUpperCase("pt-BR"));
}

export function formatDisplayName(value: string | null | undefined, fallback = "Apexy"): string {
  const clean = String(value ?? "")
    .replace(/\s+/g, " ")
    .trim();

  if (!clean) return fallback;

  return clean
    .split(" ")
    .map((part, index) => titleCaseToken(part, index))
    .join(" ");
}

export function initialsFromName(value: string | null | undefined, fallback = "A"): string {
  const formatted = formatDisplayName(value, fallback);
  const initials = formatted
    .split(" ")
    .filter(Boolean)
    .map((word) => word[0])
    .join("")
    .slice(0, 2)
    .toLocaleUpperCase("pt-BR");

  return initials || fallback.slice(0, 2).toLocaleUpperCase("pt-BR");
}
