export const ACQUISITION_COOKIE = "apex_acq_source";
export const ACQUISITION_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 dias

const VALID = ["marketplace", "vitrine", "direct"] as const;
export type AcquisitionSource = (typeof VALID)[number];

export function parseAcquisitionSource(value: string | null | undefined): AcquisitionSource {
  if (!value) return "direct";
  return VALID.find((v) => v === value) ?? "direct";
}

// ─────────────────────────────────────────────────────────────────────────────
// Last-touch attribution (Fase 4) — apx_attr cookie + apx_session_id helper
//
// Helpers server-only (cookies()) ficam em ./attribution-server.ts pra evitar
// quebrar imports client-side existentes (AttributionMarker usa este arquivo).
// Tipos compartilhados ficam aqui pra serem reusados em ambos os lados.
// ─────────────────────────────────────────────────────────────────────────────

export const SESSION_COOKIE = 'apx_session_id';
export const ATTR_COOKIE = 'apx_attr';
export const COOKIE_MAX_AGE = 30 * 86400; // 30 dias

export type AttributionSource = 'cookie' | 'utm' | 'manual';
export type ContentKind = 'blog' | 'portfolio' | 'recipe' | 'workout' | 'lesson' | 'short' | 'profile';

export interface AttributionState {
  kind: ContentKind;
  id: string;
  doctor_id: string;
  ts: number;
  source: AttributionSource;
}
