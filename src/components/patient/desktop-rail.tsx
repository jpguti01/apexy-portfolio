import type { ReactNode } from 'react'

interface Props {
  children: ReactNode
}

export function DesktopRail({ children }: Props) {
  return (
    <aside
      data-design="2.0"
      className="hidden lg:flex lg:flex-col lg:gap-4 lg:sticky lg:top-6 lg:self-start lg:max-h-[calc(100vh-3rem)] lg:overflow-y-auto lg:pr-1"
    >
      {children}
    </aside>
  )
}
