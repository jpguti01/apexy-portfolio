// src/components/patient/tokens/token-spend-modal.test.tsx
//
// Cobre:
// - render por feature (nutri_msg, photo_meal, plan_regen)
// - branch sufficient (balance >= cost) → "Usar X tokens"
// - branch insufficient (balance < cost) → link "Como ganhar tokens"
// - onConfirm é chamado quando suficiente
// - onCancel é chamado no botão "Cancelar"
// - role=dialog, aria-modal=true, aria-labelledby/aria-describedby
// - open=false → não renderiza nada

import { describe, it, expect, vi } from 'vitest'
import { render, screen, act } from '@testing-library/react'
import { TokenSpendModal } from './token-spend-modal'

function setup(overrides: Partial<Parameters<typeof TokenSpendModal>[0]> = {}) {
  const onConfirm = vi.fn(async () => {})
  const onCancel = vi.fn()
  const props = {
    open: true,
    feature: 'nutri_msg' as const,
    cost: 1,
    balance: 5,
    onConfirm,
    onCancel,
    ...overrides,
  }
  const result = render(<TokenSpendModal {...props} />)
  return { ...result, onConfirm, onCancel }
}

describe('TokenSpendModal', () => {
  it('does not render when open=false', () => {
    const { container } = setup({ open: false })
    expect(container.querySelector('[role="dialog"]')).toBeNull()
  })

  it('renders dialog with role + aria-modal', () => {
    setup()
    const dialog = screen.getByRole('dialog')
    expect(dialog).toHaveAttribute('aria-modal', 'true')
    expect(dialog).toHaveAttribute('aria-labelledby', 'token-spend-modal-title')
    expect(dialog).toHaveAttribute('aria-describedby', 'token-spend-modal-desc')
  })

  it('renders nutri_msg labels with cost=1 (singular "token")', () => {
    setup({ feature: 'nutri_msg', cost: 1, balance: 5 })
    expect(
      screen.getByText('Continuar a conversa com a Nutri')
    ).toBeInTheDocument()
    expect(
      screen.getByText(/Use 1 token pra continuar agora/)
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Usar 1 token' })).toBeInTheDocument()
  })

  it('renders photo_meal labels with cost=3 (plural "tokens")', () => {
    setup({ feature: 'photo_meal', cost: 3, balance: 10 })
    expect(screen.getByText('Analisar foto da refeição')).toBeInTheDocument()
    expect(
      screen.getByText(/Use 3 tokens pra liberar 1 análise/)
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Usar 3 tokens' })
    ).toBeInTheDocument()
  })

  it('renders plan_regen labels', () => {
    setup({ feature: 'plan_regen', cost: 5, balance: 10 })
    expect(screen.getByText('Regenerar plano alimentar')).toBeInTheDocument()
    expect(
      screen.getByText(/Use 5 tokens pra gerar um novo plano/)
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Usar 5 tokens' })
    ).toBeInTheDocument()
  })

  it('calls onConfirm when primary CTA is clicked (sufficient balance)', async () => {
    const { onConfirm } = setup({ cost: 1, balance: 5 })
    const btn = screen.getByRole('button', { name: 'Usar 1 token' })
    await act(async () => {
      btn.click()
    })
    expect(onConfirm).toHaveBeenCalledTimes(1)
  })

  it('calls onCancel when cancel button is clicked', () => {
    const { onCancel } = setup({ cost: 1, balance: 5 })
    const btn = screen.getByRole('button', { name: 'Cancelar' })
    btn.click()
    expect(onCancel).toHaveBeenCalledTimes(1)
  })

  it('renders "Como ganhar tokens" link when balance < cost', () => {
    setup({ cost: 5, balance: 2, feature: 'plan_regen' })
    const link = screen.getByRole('link', { name: 'Como ganhar tokens' })
    expect(link).toHaveAttribute('href', '/conquistas/tokens')
    // sufficient CTA must NOT be rendered
    expect(
      screen.queryByRole('button', { name: /^Usar/ })
    ).not.toBeInTheDocument()
  })

  it('does not call onConfirm when balance < cost (no primary button)', () => {
    const { onConfirm } = setup({ cost: 5, balance: 2 })
    expect(onConfirm).not.toHaveBeenCalled()
  })

  it('shows current balance in the modal', () => {
    setup({ cost: 1, balance: 42 })
    expect(screen.getByText(/Saldo atual:/)).toBeInTheDocument()
    expect(screen.getByText('42')).toBeInTheDocument()
  })

  it('shows cost row with proper plural', () => {
    setup({ cost: 3, balance: 10 })
    expect(screen.getByText('Custo')).toBeInTheDocument()
    expect(screen.getByText('3 tokens')).toBeInTheDocument()
  })

  it('disables both buttons while onConfirm is in flight', async () => {
    let resolveConfirm: () => void = () => {}
    const slow = vi.fn(
      () =>
        new Promise<void>((r) => {
          resolveConfirm = r
        })
    )
    render(
      <TokenSpendModal
        open
        feature="nutri_msg"
        cost={1}
        balance={5}
        onConfirm={slow}
        onCancel={() => {}}
      />
    )
    const primary = screen.getByRole('button', { name: 'Usar 1 token' })
    const cancel = screen.getByRole('button', { name: 'Cancelar' })

    await act(async () => {
      primary.click()
      await Promise.resolve()
    })

    expect(primary).toBeDisabled()
    expect(cancel).toBeDisabled()
    expect(primary).toHaveTextContent('Usando…')

    await act(async () => {
      resolveConfirm()
      await Promise.resolve()
    })
  })
})
