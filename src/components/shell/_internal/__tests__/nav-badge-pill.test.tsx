import { render, screen } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import { NavBadgePill } from '../nav-badge-pill'

describe('NavBadgePill', () => {
  it('renderiza IA com label correto', () => {
    render(<NavBadgePill variant="ia" />)
    expect(screen.getByText('IA')).toBeInTheDocument()
  })

  it('renderiza LIVE (AO VIVO) com pulse dot', () => {
    const { container } = render(<NavBadgePill variant="live" />)
    expect(screen.getByText('AO VIVO')).toBeInTheDocument()
    const dot = container.querySelector('.animate-pulse')
    expect(dot).toBeInTheDocument()
  })

  it('NOVO e BETA renderizam labels', () => {
    const { rerender } = render(<NavBadgePill variant="novo" />)
    expect(screen.getByText('NOVO')).toBeInTheDocument()
    rerender(<NavBadgePill variant="beta" />)
    expect(screen.getByText('BETA')).toBeInTheDocument()
  })
})
