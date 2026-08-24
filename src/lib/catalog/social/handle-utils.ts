/**
 * Catálogo Fase 2 — Utilitário de normalização de handle.
 *
 * Aceita as variantes que usuários podem digitar (com `@`, com `%40` URL-encoded,
 * sem nada) e devolve o handle canônico ou null se inválido.
 *
 * WHY rejeitar maiúsculas: handles são lowercase only no schema (constraint do
 * regex). Não fazemos `toLowerCase()` automaticamente porque dois handles que
 * diferem só por case devem ir para 404 (evita confusão de identidade).
 */

const HANDLE_REGEX = /^[a-z0-9_-]{3,30}$/;

export function normalizeHandle(raw: string): string | null {
  if (typeof raw !== 'string' || raw.length === 0) return null;

  let decoded: string;
  try {
    decoded = decodeURIComponent(raw);
  } catch {
    return null;
  }

  const stripped = decoded.startsWith('@') ? decoded.slice(1) : decoded;
  if (!HANDLE_REGEX.test(stripped)) return null;
  return stripped;
}
