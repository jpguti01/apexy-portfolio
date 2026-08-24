import { render, screen, act, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import {
  ROUTE_PROGRESS_START_EVENT,
  RouteProgressBar,
  startRouteProgressForHref,
  useRouteProgress,
  useRouteProgressLink,
} from '../route-progress-bar'

// Mock next/navigation porque o componente lê pathname/searchParams pra auto-finish
const pathnameRef = { current: '/' }
const searchParamsRef = { current: new URLSearchParams() }

vi.mock('next/navigation', () => ({
  usePathname: () => pathnameRef.current,
  useSearchParams: () => searchParamsRef.current,
}))

function Trigger() {
  const { start, finish } = useRouteProgress()
  return (
    <>
      <button onClick={start}>start</button>
      <button onClick={finish}>finish</button>
    </>
  )
}

function LinkTrigger({ href }: { href: string }) {
  const handleClick = useRouteProgressLink<HTMLAnchorElement>(href)
  return <a href={href} onClick={handleClick}>go</a>
}

describe('RouteProgressBar', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    pathnameRef.current = '/'
    searchParamsRef.current = new URLSearchParams()
    window.history.pushState({}, '', '/')
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('idle state não renderiza progressbar', () => {
    render(<RouteProgressBar />)
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument()
  })

  it('start cria progressbar com data-state="loading"', () => {
    render(<RouteProgressBar><Trigger /></RouteProgressBar>)
    act(() => { screen.getByText('start').click() })
    const bar = screen.getByRole('progressbar')
    expect(bar).toHaveAttribute('data-state', 'loading')
    expect(bar).toHaveAttribute('aria-label', expect.stringMatching(/carregando/i))
  })

  it('finish move pra data-state="finishing"', () => {
    render(<RouteProgressBar><Trigger /></RouteProgressBar>)
    act(() => { screen.getByText('start').click() })
    act(() => { screen.getByText('finish').click() })
    expect(screen.getByRole('progressbar')).toHaveAttribute('data-state', 'finishing')
  })

  it('progress sobe progressivamente mas não chega a 100 antes de finish', () => {
    render(<RouteProgressBar><Trigger /></RouteProgressBar>)
    act(() => { screen.getByText('start').click() })
    // após 1s avançou, mas ainda <95%
    act(() => { vi.advanceTimersByTime(1000) })
    const bar = screen.getByRole('progressbar')
    const v = Number(bar.getAttribute('aria-valuenow') ?? 0)
    expect(v).toBeGreaterThan(8)
    expect(v).toBeLessThan(95)
  })

  it('useRouteProgress fora do RouteProgressBar lança erro', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(() => render(<Trigger />)).toThrow(/useRouteProgress/)
    spy.mockRestore()
  })

  it('auto-finish quando pathname muda durante loading', () => {
    const { rerender } = render(<RouteProgressBar><Trigger /></RouteProgressBar>)
    act(() => { screen.getByText('start').click() })
    expect(screen.getByRole('progressbar')).toHaveAttribute('data-state', 'loading')

    // Simula nav: pathname mudou → useEffect deve disparar finish
    pathnameRef.current = '/outra-rota'
    rerender(<RouteProgressBar><Trigger /></RouteProgressBar>)

    expect(screen.getByRole('progressbar')).toHaveAttribute('data-state', 'finishing')
  })

  it('auto-finish quando searchParams muda durante loading', () => {
    const { rerender } = render(<RouteProgressBar><Trigger /></RouteProgressBar>)
    act(() => { screen.getByText('start').click() })

    searchParamsRef.current = new URLSearchParams('q=teste')
    rerender(<RouteProgressBar><Trigger /></RouteProgressBar>)

    expect(screen.getByRole('progressbar')).toHaveAttribute('data-state', 'finishing')
  })

  it('NÃO dispara finish se pathname muda mas não está loading', () => {
    const { rerender } = render(<RouteProgressBar><Trigger /></RouteProgressBar>)
    // estado idle desde o início
    pathnameRef.current = '/outra-rota'
    rerender(<RouteProgressBar><Trigger /></RouteProgressBar>)
    // continua idle — sem progressbar no DOM
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument()
  })
  it('evento global inicia progressbar', () => {
    render(<RouteProgressBar />)
    act(() => {
      window.dispatchEvent(new Event(ROUTE_PROGRESS_START_EVENT))
    })
    expect(screen.getByRole('progressbar')).toHaveAttribute('data-state', 'loading')
  })

  it('link interno para outra rota inicia progressbar no clique', () => {
    render(<RouteProgressBar><LinkTrigger href="/agenda" /></RouteProgressBar>)
    act(() => {
      fireEvent.click(screen.getByText('go'))
    })
    expect(screen.getByRole('progressbar')).toHaveAttribute('data-state', 'loading')
  })

  it('link com metaKey nao inicia progressbar', () => {
    render(<RouteProgressBar><LinkTrigger href="/agenda" /></RouteProgressBar>)
    act(() => {
      fireEvent.click(screen.getByText('go'), { metaKey: true })
    })
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument()
  })

  it('mesma rota e links externos nao iniciam progressbar', () => {
    render(<RouteProgressBar><LinkTrigger href="/" /></RouteProgressBar>)
    act(() => {
      fireEvent.click(screen.getByText('go'))
    })
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument()
    expect(startRouteProgressForHref('https://example.com/agenda')).toBe(false)
  })
})
