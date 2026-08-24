// src/components/patient/tokens/token-balance-header.test.tsx
//
// Cobre:
// - enabled=false → não renderiza nada
// - enabled=true → ícone + saldo formatado + aria-label
// - formatação de saldo >= 1000 ("1.2k", "2k")
// - hook atualiza estado quando supabase retorna novo valor

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, act } from '@testing-library/react'
import { TokenBalanceHeader, formatBalance } from './token-balance-header'

const USER = { id: 'user-1' }

interface MockClientRef {
  getUserResult: { data: { user: typeof USER | null } }
  patientResult: { data: { tokens_balance: number } | null }
}

const mockRef: MockClientRef = {
  getUserResult: { data: { user: USER } },
  patientResult: { data: { tokens_balance: 7 } },
}

vi.mock('@/lib/supabase/client', () => ({
  createClient: () => ({
    auth: {
      getUser: () => Promise.resolve(mockRef.getUserResult),
    },
    from: (_table: string) => ({
      select: () => ({
        eq: () => ({
          maybeSingle: () => Promise.resolve(mockRef.patientResult),
        }),
      }),
    }),
  }),
}))

function flush() {
  return act(async () => {
    await Promise.resolve()
    await Promise.resolve()
  })
}

describe('formatBalance', () => {
  it('returns plain string for n < 1000', () => {
    expect(formatBalance(0)).toBe('0')
    expect(formatBalance(42)).toBe('42')
    expect(formatBalance(999)).toBe('999')
  })

  it('returns "1k" for exactly 1000 (drops .0)', () => {
    expect(formatBalance(1000)).toBe('1k')
  })

  it('returns "1.2k" for 1234', () => {
    expect(formatBalance(1234)).toBe('1.2k')
  })

  it('returns "2k" for exact thousands without trailing zero', () => {
    expect(formatBalance(2000)).toBe('2k')
  })
})

describe('TokenBalanceHeader', () => {
  beforeEach(() => {
    mockRef.getUserResult = { data: { user: USER } }
    mockRef.patientResult = { data: { tokens_balance: 7 } }
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('renders nothing when enabled=false', () => {
    const { container } = render(
      <TokenBalanceHeader initialBalance={42} enabled={false} />
    )
    expect(container.firstChild).toBeNull()
  })

  it('renders icon + balance when enabled=true', () => {
    render(<TokenBalanceHeader initialBalance={5} enabled={true} />)
    const link = screen.getByRole('link')
    expect(link).toHaveAttribute('href', '/conquistas/tokens')
    expect(link).toHaveAttribute('aria-label', 'Saldo de tokens: 5')
    expect(link).toHaveTextContent('5')
  })

  it('formats balances >= 1000 as "1.2k"', () => {
    render(<TokenBalanceHeader initialBalance={1234} enabled={true} />)
    expect(screen.getByRole('link')).toHaveTextContent('1.2k')
  })

  it('aria-label reflects the current balance', () => {
    render(<TokenBalanceHeader initialBalance={123} enabled={true} />)
    expect(screen.getByRole('link')).toHaveAttribute(
      'aria-label',
      'Saldo de tokens: 123'
    )
  })

  it('updates balance from supabase on initial fetch', async () => {
    mockRef.patientResult = { data: { tokens_balance: 99 } }
    render(<TokenBalanceHeader initialBalance={5} enabled={true} />)
    // initial value before hook fires
    expect(screen.getByRole('link')).toHaveTextContent('5')
    await flush()
    // after refetch
    expect(screen.getByRole('link')).toHaveAttribute(
      'aria-label',
      'Saldo de tokens: 99'
    )
  })

  it('does not update when user is unauthenticated', async () => {
    mockRef.getUserResult = { data: { user: null } }
    mockRef.patientResult = { data: { tokens_balance: 999 } }
    render(<TokenBalanceHeader initialBalance={3} enabled={true} />)
    await flush()
    expect(screen.getByRole('link')).toHaveAttribute(
      'aria-label',
      'Saldo de tokens: 3'
    )
  })
})
