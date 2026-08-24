import { render, screen, act } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { AppShellProvider, useAppShell } from '../app-shell-context'

function Probe() {
  const { variant, collapsed, setCollapsed } = useAppShell()
  return (
    <div>
      <span data-testid="variant">{variant}</span>
      <span data-testid="collapsed">{String(collapsed)}</span>
      <button onClick={() => setCollapsed(true)}>collapse</button>
    </div>
  )
}

describe('AppShellContext', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('expõe variant + collapsed + setter', () => {
    render(
      <AppShellProvider variant="doctor" initialCollapsed={false}>
        <Probe />
      </AppShellProvider>
    )
    expect(screen.getByTestId('variant')).toHaveTextContent('doctor')
    expect(screen.getByTestId('collapsed')).toHaveTextContent('false')
  })

  it('useAppShell fora de Provider lança erro', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(() => render(<Probe />)).toThrow('useAppShell deve ser usado dentro de <AppShellProvider>')
    spy.mockRestore()
  })

  it('persiste collapsed em localStorage por variant', () => {
    render(
      <AppShellProvider variant="patient" initialCollapsed={false}>
        <Probe />
      </AppShellProvider>
    )
    act(() => screen.getByText('collapse').click())
    expect(localStorage.getItem('shell-collapsed-patient')).toBe('true')
  })

  it('chaves de variant não colidem (doctor isolado de patient)', () => {
    const { unmount } = render(
      <AppShellProvider variant="doctor" initialCollapsed={false}>
        <Probe />
      </AppShellProvider>
    )
    act(() => screen.getByText('collapse').click())
    expect(localStorage.getItem('shell-collapsed-doctor')).toBe('true')
    expect(localStorage.getItem('shell-collapsed-patient')).toBeNull()
    unmount()

    render(
      <AppShellProvider variant="patient" initialCollapsed={false}>
        <Probe />
      </AppShellProvider>
    )
    expect(screen.getByTestId('collapsed')).toHaveTextContent('false')
  })
})
