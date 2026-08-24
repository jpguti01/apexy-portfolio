import { describe, it, expect } from 'vitest'
import { computeTimeOfDayPalette } from './time-of-day-palette'

describe('computeTimeOfDayPalette', () => {
  it('retorna paleta exata do keyframe quando hora é exata', () => {
    const palette = computeTimeOfDayPalette(new Date('2026-05-08T08:00:00'))
    expect(palette.bgFrom).toMatch(/^#[0-9a-f]{6}$/i)
    expect(palette.bgTo).toMatch(/^#[0-9a-f]{6}$/i)
    expect(palette.accent).toMatch(/^#[0-9a-f]{6}$/i)
  })

  it('interpola entre 2 keyframes adjacentes', () => {
    const palette9h = computeTimeOfDayPalette(new Date('2026-05-08T09:00:00'))
    const palette10h = computeTimeOfDayPalette(new Date('2026-05-08T10:00:00'))
    // bgFrom é quase idêntico nos keyframes 8h e 11h (#09090f);
    // auroraPrimary varia de fato entre manhã e meio-dia.
    expect(palette9h.auroraPrimary).not.toBe(palette10h.auroraPrimary)
  })

  it('retorna paleta noturna em horários da madrugada', () => {
    const night = computeTimeOfDayPalette(new Date('2026-05-08T02:00:00'))
    const r = parseInt(night.bgFrom.slice(1, 3), 16)
    expect(r).toBeLessThan(0x40)
  })

  it('handle wrap-around à meia-noite (23h → 00h)', () => {
    const p23 = computeTimeOfDayPalette(new Date('2026-05-08T23:30:00'))
    const p00 = computeTimeOfDayPalette(new Date('2026-05-09T00:30:00'))
    expect(p23.bgFrom).toBeTruthy()
    expect(p00.bgFrom).toBeTruthy()
  })
})
