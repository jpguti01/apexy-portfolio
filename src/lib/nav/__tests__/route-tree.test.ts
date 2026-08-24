import { describe, it, expect } from 'vitest'
import { getRouteDirection } from '../route-tree'

describe('getRouteDirection', () => {
  it('mesma rota = fade', () => {
    expect(getRouteDirection('/hoje', '/hoje')).toBe('fade')
  })

  it('rota mais profunda = slide left (entrar mais fundo)', () => {
    expect(getRouteDirection('/pacientes', '/pacientes/abc')).toBe('left')
    expect(getRouteDirection('/agenda', '/agenda/2026/05')).toBe('left')
  })

  it('voltar pra pai = slide right', () => {
    expect(getRouteDirection('/pacientes/abc', '/pacientes')).toBe('right')
    expect(getRouteDirection('/agenda/2026/05', '/agenda')).toBe('right')
  })

  it('rota lateral (mesmo nível) = fade', () => {
    expect(getRouteDirection('/pacientes', '/agenda')).toBe('fade')
    expect(getRouteDirection('/hoje', '/conta')).toBe('fade')
  })

  it('rota lateral em nível profundo = fade', () => {
    expect(getRouteDirection('/pacientes/abc', '/agenda/xyz')).toBe('fade')
  })

  it('trata trailing slash idêntico', () => {
    expect(getRouteDirection('/pacientes', '/pacientes/')).toBe('fade')
  })

  it('root path', () => {
    expect(getRouteDirection('/', '/hoje')).toBe('left')
    expect(getRouteDirection('/hoje', '/')).toBe('right')
  })

  it('query string ignorada (não chega aqui, mas seguro)', () => {
    // usePathname não inclui query — getRouteDirection só recebe path puro
    expect(getRouteDirection('/pacientes', '/pacientes')).toBe('fade')
  })
})
