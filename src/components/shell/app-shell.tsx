'use client'

import { type FocusEvent, type ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { AppShellProvider, useAppShell } from './app-shell-context'
import type { AppShellProps } from './app-shell.types'

// SonnerProvider movido pra src/app/layout.tsx (PR 5 H1 fix): garante toast
// funcional já — não só quando variants V2 forem wireados nos PRs 9/10.

function SkipLink() {
  return (
    <a
      href="#main-content"
      className="sr-only focus-visible:not-sr-only focus-visible:fixed focus-visible:top-2 focus-visible:left-2 focus-visible:z-[100] focus-visible:bg-[var(--color-primary)] focus-visible:text-[var(--color-on-primary)] focus-visible:px-3 focus-visible:py-2 focus-visible:rounded-md focus-visible:font-medium"
    >
      Pular para o conteúdo principal
    </a>
  )
}

function AppShellRoot({ variant, children, initialCollapsed, hoverExpand }: AppShellProps) {
  return (
    <AppShellProvider
      variant={variant}
      initialCollapsed={initialCollapsed}
      hoverExpand={hoverExpand}
    >
      <SkipLink />
      <div
        data-app-shell={variant}
        className="flex min-h-screen w-full bg-[var(--color-bg)] text-[var(--color-text)]"
      >
        {children}
      </div>
    </AppShellProvider>
  )
}

function Sidebar({ children, className }: { children?: ReactNode; className?: string }) {
  const { collapsed, hoverExpand, setHoverExpanded } = useAppShell()
  const handleBlur = (event: FocusEvent<HTMLElement>) => {
    const nextFocus = event.relatedTarget
    if (!nextFocus || !event.currentTarget.contains(nextFocus as Node)) {
      setHoverExpanded(false)
    }
  }

  return (
    <aside
      aria-label="Navegação principal"
      data-collapsed={collapsed}
      onMouseEnter={hoverExpand ? () => setHoverExpanded(true) : undefined}
      onMouseLeave={hoverExpand ? () => setHoverExpanded(false) : undefined}
      onFocusCapture={hoverExpand ? () => setHoverExpanded(true) : undefined}
      onBlurCapture={hoverExpand ? handleBlur : undefined}
      className={cn(
        'hidden md:flex flex-col border-r border-[var(--color-border)] sidebar-shell-motion',
        hoverExpand && 'fixed inset-y-0 left-0 z-40 overflow-visible',
        collapsed ? 'w-[68px]' : 'w-[260px]',
        className
      )}
    >
      {children}
    </aside>
  )
}

function Main({ children, className }: { children?: ReactNode; className?: string }) {
  const { hoverExpand } = useAppShell()
  return (
    <div className={cn('flex-1 flex flex-col min-w-0', hoverExpand && 'md:ml-[68px]', className)}>
      {children}
    </div>
  )
}

function Topbar({ children, className }: { children?: ReactNode; className?: string }) {
  return (
    <header
      className={cn(
        'h-14 border-b border-[var(--color-border)] flex items-center px-4 gap-3 bg-[var(--color-bg)]/80 backdrop-blur sticky top-0 z-30',
        className
      )}
    >
      {children}
    </header>
  )
}

function Content({ children, className }: { children?: ReactNode; className?: string }) {
  return (
    <main id="main-content" className={cn('flex-1 overflow-x-hidden', className)}>
      {children}
    </main>
  )
}

/**
 * Footer slot — sticky no rodapé da sidebar via `mt-auto`. Usado pra
 * profile pack / theme toggles / HelpMenu / sign-out (Doctor/Patient V2).
 * Apex Excellence Foundation PR 0b/16.
 */
function Footer({ children, className }: { children?: ReactNode; className?: string }) {
  const { collapsed } = useAppShell()
  return (
    <div
      data-collapsed={collapsed}
      className={cn(
        'mt-auto border-t border-[var(--color-border)] p-3',
        className
      )}
    >
      {children}
    </div>
  )
}

/**
 * Brand slot — header da sidebar com logo / nome do app. Convention:
 * usado como primeiro filho dentro de <AppShell.Sidebar>.
 * Apex Excellence Foundation PR 0b/16.
 */
function Brand({ children, className }: { children?: ReactNode; className?: string }) {
  const { collapsed } = useAppShell()
  return (
    <div
      data-collapsed={collapsed}
      className={cn('flex items-center px-4 py-4', className)}
    >
      {children}
    </div>
  )
}

/**
 * MobileBottomNav slot — fixed bottom nav < md. Inclui safe-area-inset-bottom
 * pra iPhone notch. Renderiza fora da sidebar (positioned fixed pelo viewport).
 * Apex Excellence Foundation PR 0b/16.
 */
function MobileBottomNav({ children, className }: { children?: ReactNode; className?: string }) {
  return (
    <nav
      aria-label="Navegação principal"
      className={cn(
        'md:hidden fixed bottom-0 left-0 right-0 z-40',
        'bg-[var(--color-bg)]/95 backdrop-blur border-t border-[var(--color-border)]',
        'pb-[max(0px,env(safe-area-inset-bottom))]',
        className
      )}
    >
      {children}
    </nav>
  )
}

/**
 * GlobalOverlays slot — passthrough wrapper pra mounting de modais / banners
 * globais (GlobalSpecialistBanner, ApexFab, etc) dentro do shell sem afetar
 * flex layout. Apex Excellence Foundation PR 0b/16.
 */
function GlobalOverlays({ children }: { children?: ReactNode }) {
  return <>{children}</>
}

export const AppShell = Object.assign(AppShellRoot, {
  Sidebar,
  Main,
  Topbar,
  Content,
  Footer,
  Brand,
  MobileBottomNav,
  GlobalOverlays,
})
