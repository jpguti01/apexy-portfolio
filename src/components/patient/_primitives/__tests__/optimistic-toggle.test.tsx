import { render, screen, act, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import { OptimisticToggle } from '../optimistic-toggle'

describe('OptimisticToggle', () => {
  it('renderiza via render prop com value inicial', () => {
    render(
      <OptimisticToggle
        value={false}
        onToggle={async () => {}}
        render={({ value, toggle }) => (
          <button onClick={toggle}>{value ? 'ON' : 'OFF'}</button>
        )}
      />
    )
    expect(screen.getByText('OFF')).toBeInTheDocument()
  })

  it('toggle flipa optimisticamente + chama onToggle', async () => {
    const onToggle = vi.fn().mockResolvedValue(undefined)
    render(
      <OptimisticToggle
        value={false}
        onToggle={onToggle}
        render={({ value, toggle }) => (
          <button onClick={toggle}>{String(value)}</button>
        )}
      />
    )
    await act(async () => {
      fireEvent.click(screen.getByText('false'))
    })
    expect(onToggle).toHaveBeenCalledWith(true)
    expect(screen.getByText('true')).toBeInTheDocument()
  })

  it('rollback ao value original em erro', async () => {
    const onToggle = vi.fn().mockRejectedValue(new Error('boom'))
    render(
      <OptimisticToggle
        value={false}
        onToggle={onToggle}
        render={({ value, toggle }) => (
          <button onClick={toggle}>{String(value)}</button>
        )}
      />
    )
    await act(async () => {
      fireEvent.click(screen.getByText('false'))
    })
    expect(screen.getByText('false')).toBeInTheDocument()
  })
})
