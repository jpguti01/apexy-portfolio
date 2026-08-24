import { render, screen } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import { Flame } from 'lucide-react'
import { MetricCard } from '../metric-card'

describe('MetricCard', () => {
  it('renderiza value + label + icon', () => {
    render(<MetricCard icon={Flame} value="7" label="Streak" />)
    expect(screen.getByText('7')).toBeInTheDocument()
    expect(screen.getByText('Streak')).toBeInTheDocument()
  })

  it('renderiza unit ao lado do value', () => {
    render(<MetricCard icon={Flame} value="72.5" unit="kg" label="Peso" />)
    expect(screen.getByText('kg')).toBeInTheDocument()
  })

  it('renderiza context slot abaixo', () => {
    render(
      <MetricCard
        icon={Flame}
        value="7"
        label="Streak"
        context={<span data-testid="context">+1 vs ontem</span>}
      />
    )
    expect(screen.getByTestId('context')).toBeInTheDocument()
  })

  it('vira link clickable quando href passado', () => {
    render(<MetricCard icon={Flame} value="7" label="Streak" href="/conquistas" />)
    expect(screen.getByRole('link')).toHaveAttribute('href', '/conquistas')
  })

  it('chama onClick quando passado (sem href)', () => {
    const onClick = vi.fn()
    render(<MetricCard icon={Flame} value="7" label="Streak" onClick={onClick} />)
    screen.getByRole('button').click()
    expect(onClick).toHaveBeenCalledOnce()
  })

  it('estado loading exibe skeleton', () => {
    const { container } = render(<MetricCard icon={Flame} value="" label="" loading />)
    expect(container.querySelector('.animate-pulse')).toBeInTheDocument()
  })
})
