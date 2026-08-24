/**
 * Tokens de design pros emails Apexy. Tema dark warm — alinha com a
 * identidade do app (Design 2.0). Lime mantido como cor de marca.
 */
export const emailTokens = {
  color: {
    bg: '#14141a',           // warm dark (body)
    surface: '#1c1c24',      // card interno (slightly lighter)
    surfaceDeep: '#0f0f14',  // footer (slightly darker, contraste sutil)
    ink: '#f5f5f7',          // texto principal — off-white
    inkMuted: 'rgba(245, 245, 247, 0.62)',
    inkFaint: 'rgba(245, 245, 247, 0.42)',
    border: 'rgba(255, 255, 255, 0.08)',
    borderStrong: 'rgba(255, 255, 255, 0.14)',
    lime: '#c7e85a',
    limeInk: '#14141a',      // texto sobre lime (escuro)
    accentSoft: 'rgba(199, 232, 90, 0.08)',  // bg lime-tinted dark
    accentSoftBorder: 'rgba(199, 232, 90, 0.18)',
    error: '#fca5a5',
    success: '#bef264',
  },
  font: {
    display: '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    body: '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    mono: 'ui-monospace, SFMono-Regular, Menlo, monospace',
  },
  size: {
    h1: { fontSize: 32, lineHeight: '38px', letterSpacing: '0' },
    h2: { fontSize: 20, lineHeight: '26px' },
    body: { fontSize: 16, lineHeight: '24px' },
    lead: { fontSize: 18, lineHeight: '28px' },
    caption: { fontSize: 13, lineHeight: '18px' },
  },
  radius: { card: 16, button: 12, pill: 999 },
  spacing: { gutter: 32, section: 24, row: 16 },
} as const;

export type EmailCategory = 'auth' | 'transactional' | 'marketing';
