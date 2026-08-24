import { render } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import { HeroSkeleton } from '../hero-skeleton'

describe('HeroSkeleton', () => {
  it('renderiza avatar + title + subtitle skeletons', () => {
    const { container } = render(<HeroSkeleton />)
    const skeletons = container.querySelectorAll('.animate-pulse')
    expect(skeletons.length).toBeGreaterThanOrEqual(3)
  })

  it('com withHero adiciona card skeleton extra', () => {
    const { container: a } = render(<HeroSkeleton />)
    const { container: b } = render(<HeroSkeleton withHero />)
    expect(b.querySelectorAll('.animate-pulse').length).toBeGreaterThan(a.querySelectorAll('.animate-pulse').length)
  })
})
