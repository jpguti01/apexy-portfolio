const RESERVED = new Set([
  'admin',
  'apexy',
  'apex',
  'root',
  'support',
  'suporte',
  'nutri',
  'api',
  'www',
  'help',
  'ajuda',
  'official',
  'oficial',
  'criar',
  'catalogo',
  'catalog',
  'hoje',
  'login',
  'signup',
]);

const PATTERN = /^[a-z0-9_]{3,20}$/;

export function normalizeHandle(input: string): string {
  return input.trim().toLowerCase().replace(/^@+/, '');
}

export type HandleValidation = { ok: true; handle: string } | { ok: false; reason: string };

export function validateHandle(raw: string): HandleValidation {
  const handle = normalizeHandle(raw);
  if (handle.length < 3) return { ok: false, reason: 'Mínimo 3 caracteres' };
  if (handle.length > 20) return { ok: false, reason: 'Máximo 20 caracteres' };
  if (!PATTERN.test(handle)) return { ok: false, reason: 'Só letras minúsculas, números e _' };
  if (RESERVED.has(handle)) return { ok: false, reason: 'Nome reservado' };
  return { ok: true, handle };
}
