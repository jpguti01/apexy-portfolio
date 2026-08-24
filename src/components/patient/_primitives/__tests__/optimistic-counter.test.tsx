import { render, screen, act, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { OptimisticCounter } from '../optimistic-counter'

describe('OptimisticCounter', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('value inicial via render prop', () => {
    render(
      <OptimisticCounter
        value={500}
        step={250}
        onChange={async () => {}}
        render={({ value }) => <span>{value}</span>}
      />
    )
    expect(screen.getByText('500')).toBeInTheDocument()
  })

  it('increment soma step + atualiza value imediato', () => {
    render(
      <OptimisticCounter
        value={500}
        step={250}
        onChange={async () => {}}
        render={({ value, increment }) => (
          <button onClick={increment}>{value}</button>
        )}
      />
    )
    act(() => fireEvent.click(screen.getByText('500')))
    expect(screen.getByText('750')).toBeInTheDocument()
  })

  it('debounce 600ms antes de chamar onChange', () => {
    const onChange = vi.fn().mockResolvedValue(undefined)
    render(
      <OptimisticCounter
        value={500}
        step={250}
        onChange={onChange}
        render={({ value, increment }) => (
          <button onClick={increment}>{value}</button>
        )}
      />
    )
    act(() => fireEvent.click(screen.getByText('500')))
    act(() => fireEvent.click(screen.getByText('750')))
    act(() => fireEvent.click(screen.getByText('1000')))
    expect(onChange).not.toHaveBeenCalled()
    act(() => vi.advanceTimersByTime(700))
    expect(onChange).toHaveBeenCalledOnce()
    expect(onChange).toHaveBeenCalledWith(1250)
  })

  it('respeita max', () => {
    render(
      <OptimisticCounter
        value={3000}
        step={250}
        max={3000}
        onChange={async () => {}}
        render={({ value, increment }) => (
          <button onClick={increment}>{value}</button>
        )}
      />
    )
    act(() => fireEvent.click(screen.getByText('3000')))
    expect(screen.getByText('3000')).toBeInTheDocument()
  })

  it('respeita min', () => {
    render(
      <OptimisticCounter
        value={0}
        step={250}
        min={0}
        onChange={async () => {}}
        render={({ value, decrement }) => (
          <button onClick={decrement}>{value}</button>
        )}
      />
    )
    act(() => fireEvent.click(screen.getByText('0')))
    expect(screen.getByText('0')).toBeInTheDocument()
  })
})
