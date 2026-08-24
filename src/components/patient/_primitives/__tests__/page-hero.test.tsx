import { render, screen } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import { PageHero } from '../page-hero'

describe('PageHero', () => {
  it('renderiza title obrigatório', () => {
    render(<PageHero title="Hoje" />)
    expect(screen.getByRole('heading', { name: 'Hoje' })).toBeInTheDocument()
  })

  it('renderiza greeting + subtitle quando passados', () => {
    render(<PageHero greeting="Bom dia, João" title="Hoje" subtitle="Streak 7d" />)
    expect(screen.getByText('Bom dia, João')).toBeInTheDocument()
    expect(screen.getByText('Streak 7d')).toBeInTheDocument()
  })

  it('renderiza avatar com iniciais fallback', () => {
    render(<PageHero title="Hoje" avatar={{ initials: 'JG' }} />)
    expect(screen.getByText('JG')).toBeInTheDocument()
  })

  it('renderiza actions slot', () => {
    render(<PageHero title="Hoje" actions={<button>Voice</button>} />)
    expect(screen.getByRole('button', { name: 'Voice' })).toBeInTheDocument()
  })

  it('renderiza hero slot abaixo', () => {
    render(<PageHero title="Hoje" hero={<div data-testid="hero-card">Card</div>} />)
    expect(screen.getByTestId('hero-card')).toBeInTheDocument()
  })
})
