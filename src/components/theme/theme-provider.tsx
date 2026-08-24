'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { ThemeContext } from './use-theme'
import type { Theme, Accent } from '@/lib/theme/types'
import { DEFAULT_THEME, DEFAULT_ACCENT, isTheme, isAccent } from '@/lib/theme/types'
import { createClient } from '@/lib/supabase/client'

const LS_THEME = 'apex-theme'
const LS_ACCENT = 'apex-accent'
const COOKIE_THEME = 'apex-theme'
const COOKIE_ACCENT = 'apex-accent'
const COOKIE_MAX_AGE = 60 * 60 * 24 * 365 // 1 ano
const SYNC_DEBOUNCE_MS = 500

function readInitialTheme(fallback: Theme): Theme {
  if (typeof document === 'undefined') return fallback
  const fromAttr = document.documentElement.dataset.theme
  if (fromAttr && isTheme(fromAttr)) return fromAttr
  return fallback
}

function readInitialAccent(fallback: Accent): Accent {
  if (typeof document === 'undefined') return fallback
  const fromAttr = document.documentElement.dataset.accent
  if (fromAttr && isAccent(fromAttr)) return fromAttr
  return fallback
}

function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme
  try {
    localStorage.setItem(LS_THEME, theme)
  } catch {
    /* storage unavailable, ignore */
  }
  try {
    document.cookie = `${COOKIE_THEME}=${theme}; path=/; max-age=${COOKIE_MAX_AGE}; SameSite=Lax`
  } catch {
    /* cookie unavailable, ignore */
  }
}

function applyAccent(accent: Accent) {
  document.documentElement.dataset.accent = accent
  try {
    localStorage.setItem(LS_ACCENT, accent)
  } catch {
    /* storage unavailable */
  }
  try {
    document.cookie = `${COOKIE_ACCENT}=${accent}; path=/; max-age=${COOKIE_MAX_AGE}; SameSite=Lax`
  } catch {
    /* cookie unavailable */
  }
}

export function ThemeProvider({
  children,
  initialTheme = DEFAULT_THEME,
  initialAccent = DEFAULT_ACCENT,
}: {
  children: React.ReactNode
  initialTheme?: Theme
  initialAccent?: Accent
}) {
  const [theme, setThemeState] = useState<Theme>(() => readInitialTheme(initialTheme))
  const [accent, setAccentState] = useState<Accent>(() => readInitialAccent(initialAccent))
  const [isReady, setIsReady] = useState(false)
  const themeSyncTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const accentSyncTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    let cancelled = false
    async function reconcile() {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user || cancelled) {
        setIsReady(true)
        return
      }
      const { data } = await supabase
        .from('profiles')
        .select('theme_preference, accent_preference')
        .eq('user_id', user.id)
        .single()
      if (cancelled) return

      const serverTheme = data?.theme_preference
      if (serverTheme && isTheme(serverTheme) && serverTheme !== theme) {
        setThemeState(serverTheme)
        applyTheme(serverTheme)
      } else if (!serverTheme && theme) {
        await supabase
          .from('profiles')
          .update({ theme_preference: theme })
          .eq('user_id', user.id)
      }

      const serverAccent = data?.accent_preference
      if (serverAccent && isAccent(serverAccent) && serverAccent !== accent) {
        setAccentState(serverAccent)
        applyAccent(serverAccent)
      }
      // We do NOT auto-write accent back when null — null means "use default",
      // which is the intended behavior until the user explicitly picks one.

      setIsReady(true)
    }
    reconcile()
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const setTheme = useCallback((next: Theme) => {
    setThemeState(next)
    applyTheme(next)

    if (themeSyncTimer.current) clearTimeout(themeSyncTimer.current)
    themeSyncTimer.current = setTimeout(async () => {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      await supabase
        .from('profiles')
        .update({ theme_preference: next })
        .eq('user_id', user.id)
    }, SYNC_DEBOUNCE_MS)
  }, [])

  const setAccent = useCallback((next: Accent) => {
    setAccentState(next)
    applyAccent(next)

    if (accentSyncTimer.current) clearTimeout(accentSyncTimer.current)
    accentSyncTimer.current = setTimeout(async () => {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      await supabase
        .from('profiles')
        .update({ accent_preference: next })
        .eq('user_id', user.id)
    }, SYNC_DEBOUNCE_MS)
  }, [])

  return (
    <ThemeContext.Provider value={{ theme, setTheme, accent, setAccent, isReady }}>
      {children}
    </ThemeContext.Provider>
  )
}
