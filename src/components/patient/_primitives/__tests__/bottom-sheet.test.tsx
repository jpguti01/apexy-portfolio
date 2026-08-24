import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import { BottomSheet } from '../bottom-sheet'

describe('BottomSheet', () => {
  it('NÃO renderiza children quando closed', () => {
    render(
      <BottomSheet open={false} onOpenChange={() => {}}>
        <p>Conteúdo</p>
      </BottomSheet>
    )
    expect(screen.queryByText('Conteúdo')).not.toBeInTheDocument()
  })

  it('renderiza children quando open', () => {
    render(
      <BottomSheet open onOpenChange={() => {}} title="Test sheet">
        <p>Conteúdo</p>
      </BottomSheet>
    )
    expect(screen.getByText('Conteúdo')).toBeInTheDocument()
  })

  it('aria-label vem do title', () => {
    render(
      <BottomSheet open onOpenChange={() => {}} title="Detalhes">
        <p>Conteúdo</p>
      </BottomSheet>
    )
    expect(screen.getByRole('dialog')).toHaveAttribute('aria-label', 'Detalhes')
  })

  it('Esc dispara onOpenChange(false)', () => {
    const onOpenChange = vi.fn()
    render(
      <BottomSheet open onOpenChange={onOpenChange} title="Test">
        <p>Conteúdo</p>
      </BottomSheet>
    )
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it('click no backdrop fecha quando closeOnBackdropClick=true (default)', () => {
    const onOpenChange = vi.fn()
    render(
      <BottomSheet open onOpenChange={onOpenChange} title="Test">
        <p>Conteúdo</p>
      </BottomSheet>
    )
    const backdrop = screen.getByTestId('bottom-sheet-backdrop')
    fireEvent.click(backdrop)
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })
})
