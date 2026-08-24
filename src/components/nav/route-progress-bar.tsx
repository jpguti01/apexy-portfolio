'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
  type MouseEventHandler,
  type ReactNode,
} from 'react'
import { usePathname, useSearchParams } from 'next/navigation'

type State = 'idle' | 'loading' | 'finishing'

interface Ctx {
  state: State
  progress: number
  start: () => void
  finish: () => void
}

const C = createContext<Ctx | null>(null)

export const ROUTE_PROGRESS_START_EVENT = 'apexy:route-progress:start'
export const ROUTE_PROGRESS_FINISH_EVENT = 'apexy:route-progress:finish'

export function useRouteProgress(): Ctx {
  const v = useContext(C)
  if (!v) throw new Error('useRouteProgress deve ser usado dentro de <RouteProgressBar>')
  return v
}

function isModifiedNavigationClick(event: MouseEvent<HTMLElement>) {
  return event.metaKey || event.altKey || event.ctrlKey || event.shiftKey || event.button !== 0
}

export function shouldStartRouteProgressForHref(href: string) {
  if (typeof window === 'undefined' || !href) return false
  if (href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) return false

  try {
    const current = new URL(window.location.href)
    const target = new URL(href, current)
    if (target.origin !== current.origin) return false
    return target.pathname !== current.pathname || target.search !== current.search
  } catch {
    return false
  }
}

export function startRouteProgress() {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new Event(ROUTE_PROGRESS_START_EVENT))
}

export function finishRouteProgress() {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new Event(ROUTE_PROGRESS_FINISH_EVENT))
}

export function startRouteProgressForHref(href: string) {
  if (!shouldStartRouteProgressForHref(href)) return false
  startRouteProgress()
  return true
}

export function useRouteProgressLink<T extends HTMLElement = HTMLAnchorElement>(
  href: string,
  onClick?: MouseEventHandler<T>,
): MouseEventHandler<T> {
  return useCallback((event) => {
    onClick?.(event)
    if (event.defaultPrevented || isModifiedNavigationClick(event as unknown as MouseEvent<HTMLElement>)) return
    startRouteProgressForHref(href)
  }, [href, onClick])
}

interface Props {
  children?: ReactNode
}

/**
 * RouteProgressBar — barra fina (2px) no topo da viewport, lime, mostra
 * progresso durante navegação. Apex Excellence Foundation PR 6/16.
 *
 * - Auto-finish quando pathname OU searchParams mudam (rota carregou).
 * - Curva de subida assintótica: cresce rápido até ~30%, devagar rumo a 95%
 *   (evita parecer travado em valores altos).
 * - Acessível: role="progressbar" + aria-valuenow + aria-label dinâmico.
 *
 * Uso: renderizar UMA vez no root layout. Componentes chamam `useRouteProgress()`
 * pra obter `start`/`finish`. O hook `useRouter` em PR futuro (B6.2) integra
 * auto-start em navegação programática.
 */
export function RouteProgressBar({ children }: Props) {
  const [state, setState] = useState<State>('idle')
  const [progress, setProgress] = useState(0)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const finishTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const pathname = usePathname()
  const params = useSearchParams()

  const clearAll = useCallback(() => {
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null }
    if (finishTimerRef.current) { clearTimeout(finishTimerRef.current); finishTimerRef.current = null }
  }, [])

  const start = useCallback(() => {
    clearAll()
    setState('loading')
    setProgress(12)
    timerRef.current = setInterval(() => {
      setProgress((p) => Math.min(p + (95 - p) * 0.1, 95))
    }, 80)
  }, [clearAll])

  const finish = useCallback(() => {
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null }
    if (finishTimerRef.current) { clearTimeout(finishTimerRef.current); finishTimerRef.current = null }
    setProgress(100)
    setState('finishing')
    finishTimerRef.current = setTimeout(() => {
      setState('idle')
      setProgress(0)
      finishTimerRef.current = null
    }, 180)
  }, [])

  // Auto-finish quando pathname/searchParams mudam (= nav completou).
  // Usa state como dep mas não causa loop porque finish só roda se loading.
  useEffect(() => {
    if (state === 'loading') finish()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, params])

  // Cleanup ao desmontar
  useEffect(() => clearAll, [clearAll])

  useEffect(() => {
    window.addEventListener(ROUTE_PROGRESS_START_EVENT, start)
    window.addEventListener(ROUTE_PROGRESS_FINISH_EVENT, finish)
    return () => {
      window.removeEventListener(ROUTE_PROGRESS_START_EVENT, start)
      window.removeEventListener(ROUTE_PROGRESS_FINISH_EVENT, finish)
    }
  }, [start, finish])

  const ctx = useMemo<Ctx>(
    () => ({ state, progress, start, finish }),
    [state, progress, start, finish]
  )

  return (
    <C.Provider value={ctx}>
      {state !== 'idle' && (
        <div
          role="progressbar"
          aria-label="Carregando página"
          aria-valuenow={Math.round(progress)}
          aria-valuemin={0}
          aria-valuemax={100}
          data-state={state}
          className="fixed left-0 right-0 top-0 z-[60] h-[2px] pointer-events-none"
        >
          <div
            className="route-progress-fill h-full bg-[var(--color-primary)] transition-[transform,opacity] duration-[160ms] ease-out"
            style={{
              transform: `scaleX(${progress / 100})`,
              opacity: state === 'finishing' ? 0 : 1,
              boxShadow: '0 0 8px rgb(var(--color-primary-rgb) / 0.6)',
            }}
          />
        </div>
      )}
      {children}
    </C.Provider>
  )
}
