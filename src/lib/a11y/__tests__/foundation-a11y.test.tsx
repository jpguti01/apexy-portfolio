/**
 * PR 15/16 — Apex Excellence Foundation: a11y baseline (unit-level via vitest-axe).
 *
 * Valida que os componentes Foundation (AppShell + Skeleton primitivos +
 * RouteProgressBar) não introduzem violations critical/serious do axe-core.
 *
 * Cobertura E2E em rotas reais autenticadas fica documentada como PR 15b
 * (Playwright + cookies de sessão por role) — ver
 * `docs/superpowers/notes/2026-05-29-pr-15b-playwright-a11y-e2e.md`.
 */
import { render } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import * as axeMatchers from 'vitest-axe/matchers'
import { axe } from 'vitest-axe'

// `toHaveNoViolations` é uma matcher do vitest-axe injetada em runtime.
expect.extend(axeMatchers)

vi.mock('next/navigation', () => ({
  usePathname: () => '/',
  useSearchParams: () => new URLSearchParams(),
  useRouter: () => ({
    push: vi.fn(),
    prefetch: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    refresh: vi.fn(),
  }),
}))

import { AppShell } from '@/components/shell/app-shell'
import {
  Skeleton,
  SkeletonCard,
  SkeletonHeroPanel,
  SkeletonStat,
  SkeletonAvatar,
  SkeletonText,
  SkeletonTableRow,
  SkeletonChartArea,
} from '@/components/ui/skeleton'
import { RouteProgressBar } from '@/components/nav/route-progress-bar'

describe('Foundation a11y baseline (vitest-axe)', () => {
  it('AppShell completo (sidebar + topbar + content) sem violations', async () => {
    const { container } = render(
      <AppShell variant="doctor">
        <AppShell.Sidebar>
          <nav aria-label="Menu lateral">
            <ul>
              <li>
                <a href="/x">Pacientes</a>
              </li>
              <li>
                <a href="/y">Agenda</a>
              </li>
            </ul>
          </nav>
        </AppShell.Sidebar>
        <AppShell.Main>
          <AppShell.Topbar>
            <h1>Título</h1>
          </AppShell.Topbar>
          <AppShell.Content>
            <p>Conteúdo principal</p>
          </AppShell.Content>
        </AppShell.Main>
      </AppShell>
    )
    const results = await axe(container)
    // @ts-expect-error matcher injetada via expect.extend acima
    expect(results).toHaveNoViolations()
  })

  it('Skeleton primitivos (8 variantes) sem violations', async () => {
    const { container } = render(
      <div>
        <Skeleton width={120} height={20} />
        <Skeleton variant="text" width="80%" />
        <SkeletonCard />
        <SkeletonHeroPanel />
        <SkeletonStat />
        <SkeletonAvatar size={40} />
        <SkeletonText lines={3} />
        <div>
          <SkeletonTableRow cols={4} />
          <SkeletonTableRow cols={4} />
        </div>
        <SkeletonChartArea />
      </div>
    )
    const results = await axe(container)
    // @ts-expect-error matcher injetada via expect.extend acima
    expect(results).toHaveNoViolations()
  })

  it('RouteProgressBar idle (não renderiza barra) + children sem violations', async () => {
    const { container } = render(
      <RouteProgressBar>
        <main>
          <h1>Página</h1>
          <p>Texto</p>
        </main>
      </RouteProgressBar>
    )
    const results = await axe(container)
    // @ts-expect-error matcher injetada via expect.extend acima
    expect(results).toHaveNoViolations()
  })
})
