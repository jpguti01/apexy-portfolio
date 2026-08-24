import { describe, expect, it } from 'vitest'
import {
  getTimeTicks,
  getWeightDomain,
  prepareWeightSeries,
} from './weight-series'

describe('weight series', () => {
  it('orders measurements and keeps the latest value for duplicate days', () => {
    const series = prepareWeightSeries([
      { date: '2026-07-28', weight: 86 },
      { date: '2026-07-20', weight: 85.4 },
      { date: '2026-07-28T18:00:00Z', weight: 86.2 },
    ])

    expect(series.map((point) => point.date)).toEqual(['2026-07-20', '2026-07-28'])
    expect(series.at(-1)?.weight).toBe(86.2)
  })

  it('creates a readable domain for stable measurements', () => {
    const series = prepareWeightSeries([
      { date: '2026-07-20', weight: 86 },
      { date: '2026-07-28', weight: 86.1 },
    ])

    expect(getWeightDomain(series)).toEqual([85, 87])
  })

  it('keeps an empty domain finite', () => {
    expect(getWeightDomain([])).toEqual([0, 1])
  })

  it('includes the target and exposes three meaningful time ticks', () => {
    const series = prepareWeightSeries([
      { date: '2026-07-01', weight: 86 },
      { date: '2026-07-10', weight: 86.5 },
      { date: '2026-07-20', weight: 87 },
      { date: '2026-07-28', weight: 87.5 },
    ])

    const [min, max] = getWeightDomain(series, 90)
    expect(min).toBeLessThan(86)
    expect(max).toBeGreaterThan(90)
    expect(getTimeTicks(series)).toHaveLength(3)
  })
})
