import { describe, expect, it } from 'vitest'
import {
  buildStudioPublicationHref,
  computeStudioReadiness,
  generateStudioPackage,
  getStudioTemplate,
  normalizeHashtags,
  scoreStudioPackage,
} from './production-engine'

describe('studio production engine', () => {
  it('generates a usable publishing package for marketplace video posts', () => {
    const template = getStudioTemplate('quick-recipe')
    const pkg = generateStudioPackage(template, 'guided')

    expect(pkg.title).toBe('Receita rapida com macros')
    expect(pkg.caption).toContain(template.cta)
    expect(pkg.hashtags).toContain('receita-fit')
    expect(pkg.overlays.some((overlay) => overlay.macros)).toBe(true)
    expect(pkg.platforms).toEqual(['instagram', 'tiktok', 'youtube'])
    expect(pkg.viralScore).toBeGreaterThanOrEqual(70)
  })

  it('builds the destination URL with topic, angle, source and platforms', () => {
    const template = getStudioTemplate('trend-react')
    const pkg = generateStudioPackage(template, 'teleprompter', 35)
    const href = buildStudioPublicationHref(template, pkg)
    const url = new URL(href, 'https://apexy.app')

    expect(url.pathname).toBe('/marketplace/conteudo/videos/novo')
    expect(url.searchParams.get('source')).toBe('apex-studio')
    expect(url.searchParams.get('template')).toBe('trend-react')
    expect(url.searchParams.get('platforms')).toBe('instagram,tiktok,youtube')
    expect(url.searchParams.get('topic')).toBe(pkg.title)
    expect(url.searchParams.get('hashtags')).toContain('tiktok-nutri')
  })

  it('flags readiness issues without blocking the upload flow', () => {
    const signals = computeStudioReadiness({
      hasCamera: true,
      hasMic: true,
      brightness: 42,
      audioLevel: 70,
      hasFrame: false,
    })

    expect(signals.find((signal) => signal.id === 'light')?.status).toBe('warn')
    expect(signals.find((signal) => signal.id === 'noise')?.status).toBe('warn')
    expect(signals.find((signal) => signal.id === 'framing')?.status).toBe('idle')
  })

  it('normalizes duplicate and accented hashtags', () => {
    expect(normalizeHashtags(['#Proteina', 'proteína', 'Cafe da manhã', ''])).toEqual([
      'proteina',
      'cafe-da-manha',
    ])
  })

  it('keeps score bounded for every template and mode', () => {
    const template = getStudioTemplate('compare')
    expect(scoreStudioPackage(template, 'guided', 30)).toBeLessThanOrEqual(98)
    expect(scoreStudioPackage(template, 'teleprompter', 999)).toBeGreaterThan(40)
  })
})
