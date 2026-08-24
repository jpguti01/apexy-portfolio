import { Font } from '@react-pdf/renderer';

let registered = false;

/**
 * Uses PDF built-in fonts (Helvetica family + Courier).
 *
 * Why not register custom Inter here:
 * - Some runtime PDF renderers still fail on subsetted web fonts through fontkit.
 * - Built-in fonts are guaranteed by the PDF spec and do not require Font.register.
 * - Brand consistency in these React PDF paths comes from layout, color, imagery,
 *   and the print-ready HTML renderers, which now use Inter directly.
 *
 * Mapping:
 * - Inter display/bold -> Helvetica-Bold
 * - Inter regular -> Helvetica
 * - JetBrains Mono -> Courier
 */
export function ensureFontsRegistered() {
  if (registered) return;
  Font.registerHyphenationCallback((word) => [word]);
  registered = true;
}
