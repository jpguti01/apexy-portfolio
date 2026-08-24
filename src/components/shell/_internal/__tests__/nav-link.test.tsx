import { render, screen } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import { NavLink } from '../nav-link'
import { Home } from 'lucide-react'

vi.mock('next/navigation', () => ({
  useRouter: () => ({ prefetch: vi.fn() }),
}))

describe('NavLink primitive', () => {
  it('renderiza com label + ícone', () => {
    render(
      <NavLink href="/x" label="Home" icon={Home} active={false} collapsed={false} />
    )
    expect(screen.getByText('Home')).toBeInTheDocument()
  })

  it('aria-current="page" quando active', () => {
    render(<NavLink href="/x" label="Home" icon={Home} active collapsed={false} />)
    const link = screen.getByRole('link')
    expect(link).toHaveAttribute('aria-current', 'page')
  })

  it('collapsed esconde label + adiciona title attr', () => {
    render(<NavLink href="/x" label="Home" icon={Home} active={false} collapsed />)
    expect(screen.getByText('Home')).toHaveAttribute('data-hidden', 'true')
    expect(screen.getByRole('link')).toHaveAttribute('title', 'Home')
  })

  it('badge slot renderiza quando passado e não colapsado', () => {
    render(
      <NavLink
        href="/x"
        label="Home"
        icon={Home}
        active={false}
        collapsed={false}
        badge={<span data-testid="badge">B</span>}
      />
    )
    expect(screen.getByTestId('badge')).toBeInTheDocument()
  })

  it('badge não renderiza quando colapsado', () => {
    render(
      <NavLink
        href="/x"
        label="Home"
        icon={Home}
        active={false}
        collapsed
        badge={<span data-testid="badge">B</span>}
      />
    )
    expect(screen.getByTestId('badge').parentElement).toHaveAttribute('data-hidden', 'true')
  })

  it('variant="patient-pill" active renderiza pill animado com layoutId', () => {
    const { container } = render(
      <NavLink
        href="/x"
        label="Home"
        icon={Home}
        active
        collapsed={false}
        variant="patient-pill"
        activeLayoutId="patient-nav-active"
      />
    )
    // motion.span renderiza span no DOM. Confirmamos via class única do pill.
    const pill = container.querySelector('.bg-brand-primary-soft-15')
    expect(pill).toBeInTheDocument()
  })
})
