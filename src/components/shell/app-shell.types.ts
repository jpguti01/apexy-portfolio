export type AppShellVariant = 'patient' | 'doctor' | 'admin' | 'gym'

export interface AppShellContextValue {
  variant: AppShellVariant
  collapsed: boolean
  setCollapsed: (v: boolean) => void
  hoverExpand: boolean
  setHoverExpanded: (v: boolean) => void
  mobileDrawerOpen: boolean
  setMobileDrawerOpen: (v: boolean) => void
}

export interface AppShellProps {
  variant: AppShellVariant
  children: React.ReactNode
  /** Override do estado inicial de collapse (default: lê localStorage `shell-collapsed-{variant}`) */
  initialCollapsed?: boolean
  hoverExpand?: boolean
}
