'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { AppShellContextValue, AppShellVariant } from './app-shell.types'

const Ctx = createContext<AppShellContextValue | null>(null)

export function useAppShell(): AppShellContextValue {
  const v = useContext(Ctx)
  if (!v) throw new Error('useAppShell deve ser usado dentro de <AppShellProvider>')
  return v
}

interface ProviderProps {
  variant: AppShellVariant
  initialCollapsed?: boolean
  hoverExpand?: boolean
  children: ReactNode
}

export function AppShellProvider({
  variant,
  initialCollapsed = false,
  hoverExpand = false,
  children,
}: ProviderProps) {
  // KNOWN: hidration-time width flash quando localStorage diverge do initialCollapsed.
  // PR futura (cookie-based SSR) elimina. Por ora aceitamos — transition-[width] suaviza.
  const storageKey = `shell-collapsed-${variant}`
  const [persistentCollapsed, setPersistentCollapsed] = useState<boolean>(initialCollapsed)
  const [hoverExpanded, setHoverExpanded] = useState(false)
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false)
  const collapsed = hoverExpand ? !hoverExpanded : persistentCollapsed

  useEffect(() => {
    if (hoverExpand) return
    try {
      const saved = typeof window !== 'undefined' ? window.localStorage.getItem(storageKey) : null
      if (saved !== null) setPersistentCollapsed(saved === 'true')
    } catch {
      // localStorage indisponível (private mode, quota, etc) — usa initialCollapsed
    }
  }, [hoverExpand, storageKey])

  const setCollapsed = useCallback((v: boolean) => {
    if (hoverExpand) {
      setHoverExpanded(!v)
      return
    }
    setPersistentCollapsed(v)
    try {
      if (typeof window !== 'undefined') window.localStorage.setItem(storageKey, String(v))
    } catch {
      // ignora — estado em memória continua válido
    }
  }, [hoverExpand, storageKey])

  const value = useMemo(
    () => ({
      variant,
      collapsed,
      setCollapsed,
      hoverExpand,
      setHoverExpanded,
      mobileDrawerOpen,
      setMobileDrawerOpen,
    }),
    [variant, collapsed, setCollapsed, hoverExpand, mobileDrawerOpen]
  )

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
