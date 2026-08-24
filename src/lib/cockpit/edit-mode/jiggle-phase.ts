/**
 * Deterministic per-id phase for the iPhone-edit-mode jiggle.
 *
 * We want each card to wobble at a slightly different offset so the whole
 * cockpit feels organic (not synchronized like a marching band). Using
 * Math.random() would break SSR hydration, so we hash the panel id into a
 * stable [0, 1) float and convert it to a delay in seconds.
 */

/** Simple FNV-ish 32-bit hash of a string — stable across Node/Browser, SSR-safe. */
export function hashString(input: string): number {
  let h = 2166136261 >>> 0
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i)
    h = Math.imul(h, 16777619) >>> 0
  }
  return h >>> 0
}

/** Normalize hash to [0, 1). */
export function phaseFromId(id: string): number {
  return hashString(id) / 0xffffffff
}

/**
 * Delay in seconds for a jiggle animation cycle, given a panel id.
 *
 * @param id   panel id
 * @param max  max delay (defaults 0.3s — same range as Math.random() * 0.3)
 */
export function jiggleDelay(id: string, max = 0.3): number {
  return phaseFromId(id) * max
}

/**
 * Slight per-card rotation amplitude variance (1.0..1.4 deg) so cards don't
 * all rock the exact same arc — keeps the effect alive without looking glitchy.
 */
export function jiggleAmplitude(id: string): number {
  // map phase 0..1 → 1.0..1.4 deg
  return 1.0 + phaseFromId(id) * 0.4
}
