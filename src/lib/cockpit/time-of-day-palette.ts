export interface TimeOfDayPalette {
  /** Cor de partida do gradient de fundo (hex). */
  bgFrom: string
  /** Cor de chegada do gradient de fundo (hex). */
  bgTo: string
  /** Cor de acento (lime ancorado, mas com leve variação por hora). */
  accent: string
  /** Para a aurora: cor da banda principal. */
  auroraPrimary: string
  /** Para a aurora: cor da banda secundária. */
  auroraSecondary: string
}

interface Keyframe extends TimeOfDayPalette {
  hourAnchor: number
}

// Backgrounds ancorados em --color-bg (#09090f) com tints minimalistas no bgTo,
// mantendo o storytelling de hora-do-dia carregado principalmente pelas auroras.
const KEYFRAMES: Keyframe[] = [
  // 00h — madrugada profunda
  { hourAnchor: 0,  bgFrom: '#09090f', bgTo: '#0c0b14', accent: '#a8e870', auroraPrimary: '#5b3aa3', auroraSecondary: '#a8e870' },
  // 04h — alvorecer fria
  { hourAnchor: 4,  bgFrom: '#09090f', bgTo: '#0a0c14', accent: '#b5ee7a', auroraPrimary: '#3d7eb8', auroraSecondary: '#b5ee7a' },
  // 08h — manhã morna
  { hourAnchor: 8,  bgFrom: '#09090f', bgTo: '#0a0d12', accent: '#c4f57a', auroraPrimary: '#6cc8d8', auroraSecondary: '#c4f57a' },
  // 11h — meio-dia
  { hourAnchor: 11, bgFrom: '#09090f', bgTo: '#0b0d11', accent: '#d4f56a', auroraPrimary: '#8fdfd9', auroraSecondary: '#d4f56a' },
  // 14h — tarde quente
  { hourAnchor: 14, bgFrom: '#0a090f', bgTo: '#0d0b0e', accent: '#d4f56a', auroraPrimary: '#c87a4a', auroraSecondary: '#d4f56a' },
  // 18h — entardecer
  { hourAnchor: 18, bgFrom: '#09090f', bgTo: '#0c0a13', accent: '#c4ee70', auroraPrimary: '#a05ab5', auroraSecondary: '#c4ee70' },
  // 21h — noite
  { hourAnchor: 21, bgFrom: '#09090f', bgTo: '#0c0b14', accent: '#b8e870', auroraPrimary: '#7345a3', auroraSecondary: '#b8e870' },
  // 24h — wrap (igual 00h)
  { hourAnchor: 24, bgFrom: '#09090f', bgTo: '#0c0b14', accent: '#a8e870', auroraPrimary: '#5b3aa3', auroraSecondary: '#a8e870' },
]

function hexToRgb(hex: string): [number, number, number] {
  const m = hex.replace('#', '')
  return [parseInt(m.slice(0, 2), 16), parseInt(m.slice(2, 4), 16), parseInt(m.slice(4, 6), 16)]
}

function rgbToHex(r: number, g: number, b: number): string {
  const c = (n: number) => Math.round(Math.max(0, Math.min(255, n))).toString(16).padStart(2, '0')
  return `#${c(r)}${c(g)}${c(b)}`
}

function lerpHex(from: string, to: string, t: number): string {
  const [fr, fg, fb] = hexToRgb(from)
  const [tr, tg, tb] = hexToRgb(to)
  return rgbToHex(fr + (tr - fr) * t, fg + (tg - fg) * t, fb + (tb - fb) * t)
}

export function computeTimeOfDayPalette(now: Date = new Date()): TimeOfDayPalette {
  const hour = now.getHours() + now.getMinutes() / 60

  let current = KEYFRAMES[0]
  let next = KEYFRAMES[1]
  for (let i = 0; i < KEYFRAMES.length - 1; i++) {
    if (hour >= KEYFRAMES[i].hourAnchor && hour < KEYFRAMES[i + 1].hourAnchor) {
      current = KEYFRAMES[i]
      next = KEYFRAMES[i + 1]
      break
    }
  }

  const span = next.hourAnchor - current.hourAnchor
  const t = span === 0 ? 0 : (hour - current.hourAnchor) / span

  return {
    bgFrom: lerpHex(current.bgFrom, next.bgFrom, t),
    bgTo: lerpHex(current.bgTo, next.bgTo, t),
    accent: lerpHex(current.accent, next.accent, t),
    auroraPrimary: lerpHex(current.auroraPrimary, next.auroraPrimary, t),
    auroraSecondary: lerpHex(current.auroraSecondary, next.auroraSecondary, t),
  }
}
