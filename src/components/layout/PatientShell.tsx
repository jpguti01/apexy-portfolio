'use client'

import { useState, type FocusEvent } from 'react'
import { useTranslations } from 'next-intl'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { motion, LayoutGroup, useReducedMotion } from 'framer-motion'
import { ApexySymbol } from '@/components/brand/apexy-logo'
import {
  LayoutGrid,
  Crown, LogOut,
  Activity, User,
  Compass, PenSquare, TrendingUp, Trophy,
  Store, Dna, type LucideIcon,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { createClient } from '@/lib/supabase/client'
import { springLayout, tapScale } from '@/lib/motion/presets'
import { ApexFab } from '@/components/patient/apex/apex-fab'
import { TierBadge } from '@/components/patient/tier/tier-badge'
import { type AchievementTier } from '@/lib/achievements/tiers'
import { ThemeToggleButton } from '@/components/theme/theme-toggle-button'
import { AccentToggleButton } from '@/components/theme/accent-toggle-button'
import { ApexToastHost } from '@/components/apex-proactive/apex-toast-host'
import { HelpMenu } from '@/components/help/help-menu'
import { GlobalSpecialistBanner } from '@/components/patient/specialist/global-specialist-banner'
import { startRouteProgressForHref, useRouteProgressLink } from '@/components/nav/route-progress-bar'
import { useHoverPrefetch } from '@/lib/nav/prefetch'
import { formatDisplayName, initialsFromName } from '@/lib/display/name'

const TIER_PILL: Record<'free' | 'pro' | 'master', { label: string; color: string }> = {
  free: { label: 'Free', color: 'border-[var(--color-border)] bg-[var(--material-control)] text-text-muted' },
  pro: { label: 'Pro', color: 'border-brand-orange/30 bg-brand-orange/15 text-brand-orange' },
  master: { label: 'Master', color: 'border-purple-500/30 bg-purple-500/15 text-purple-400' },
}

// Desktop sidebar — todos os itens disponíveis (sem corte).
const mainNav = [
  { name: 'Hoje', href: '/hoje', icon: LayoutGrid },
  { name: 'Meu Plano', href: '/meu-plano', icon: Activity },
  { name: 'Catálogo', href: '/catalogo', icon: Compass },
  { name: 'Meus Especialistas', href: '/especialistas', icon: Store },
  { name: 'Progresso', href: '/progresso', icon: TrendingUp },
  { name: 'Hormonal', href: '/hormonios', icon: Dna },
  { name: 'Conquistas', href: '/conquistas', icon: Trophy },
]

const communityNav = [
  { name: 'Criar', href: '/criar', icon: PenSquare },
]

type PremiumNavItem = {
  name: string
  href: string
  icon: LucideIcon
  /** Quando definido, item só aparece se o tier do usuário estiver na lista. */
  gates?: ReadonlyArray<'free' | 'pro' | 'master'>
  /** Texto curto exibido no badge à direita (em vez do tier do usuário). */
  badge?: string
}

const premiumNav: ReadonlyArray<PremiumNavItem> = [
  { name: 'Planos', href: '/plano-profissional', icon: Crown },
]

// Mobile bottom nav — 5 essenciais selecionados do desktop (estilo TikTok).
// O slot "Você" mostra a foto de perfil do paciente (identidade).
// Itens não-selecionados (Conquistas, Especialistas, Progresso, Planos)
// continuam acessíveis via rotas diretas e cards internos em /hoje e /voce.
const mobileNav = [
  { name: 'Hoje', href: '/hoje', icon: LayoutGrid },
  { name: 'Plano', href: '/meu-plano', icon: Activity },
  { name: 'Criar', href: '/criar', icon: PenSquare },
  { name: 'Catálogo', href: '/catalogo', icon: Compass },
  { name: 'Você', href: '/voce', icon: User },
]

function PatientSidebarNavLink({
  href,
  name,
  Icon,
  isActive,
  collapsed,
  tourKey,
  leading,
  trailing,
}: {
  href: string
  name: string
  Icon?: LucideIcon
  isActive: boolean
  collapsed: boolean
  tourKey?: string
  leading?: React.ReactNode
  trailing?: React.ReactNode
}) {
  const prefetchProps = useHoverPrefetch(href)
  const handleClick = useRouteProgressLink<HTMLAnchorElement>(href)
  const shouldReduceMotion = useReducedMotion()
  const layoutTransition = shouldReduceMotion ? { duration: 0 } : springLayout

  return (
    <motion.div
      className="relative"
      whileHover={collapsed || shouldReduceMotion ? undefined : { x: 2 }}
      transition={layoutTransition}
    >
      <Link
        href={href}
        {...prefetchProps}
        onClick={handleClick}
        title={collapsed ? name : undefined}
        data-tour={tourKey}
        aria-current={isActive ? 'page' : undefined}
        className={cn(
          'nav-source-link text-[13.5px] tracking-normal transition-[padding,gap,color] duration-[260ms] ease-[cubic-bezier(0.32,0.72,0,1)]',
          collapsed ? 'nav-source-link-collapsed justify-center px-2.5 gap-0' : 'px-3.5 gap-3',
          isActive && 'nav-source-link-motion-active'
        )}
      >
        {isActive && (
          <motion.span
            layoutId="patient-sidebar-active-pill"
            className="nav-source-link-glide"
            transition={layoutTransition}
          >
            <span className="nav-source-link-rail" />
          </motion.span>
        )}
        {leading ?? (Icon ? (
          <Icon size={20} className={cn('relative z-10 flex-shrink-0', isActive && 'text-brand-primary')} />
        ) : null)}
        <span className="sidebar-reveal-text relative z-10" data-hidden={collapsed}>
          {name}
        </span>
        {trailing}
      </Link>
    </motion.div>
  )
}

export default function PatientShell({
  children,
  tokensSlot,
  tier = 'free',
  achievementTier = 'bronze',
  patientLevel = 1,
  unseenSpecialistMessage = null,
  avatarUrl = null,
  patientName = 'Você',
}: {
  children: React.ReactNode
  // showCatalog mantido no tipo da chamada (parent passa), mas não é mais usado:
  // Catálogo é item permanente da navegação do paciente.
  showCatalog?: boolean
  // Slot opcional para o saldo de tokens (sempre visível quando feature flag on).
  // Renderizado ao lado do toggle de tema no desktop e fixo no topo-direito no mobile.
  tokensSlot?: React.ReactNode
  tier?: 'free' | 'pro' | 'master'
  /** Tier de conquista do paciente (Bronze -> Surreal), default bronze. */
  achievementTier?: AchievementTier
  /** Level atual do paciente, default 1. */
  patientLevel?: number
  /** Última mensagem proativa unseen do especialista (Master only). */
  unseenSpecialistMessage?: { id: string; content: string } | null
  /** URL da foto de perfil — usado no slot "Você" do mobile bottom nav. */
  avatarUrl?: string | null
  /** Nome do paciente — usado pra gerar iniciais quando não há avatar. */
  patientName?: string
}) {
  const pathname = usePathname()
  const router = useRouter()
  const tHormone = useTranslations('hormone-care')
  const displayPatientName = formatDisplayName(patientName, 'Você')
  const [sidebarExpanded, setSidebarExpanded] = useState(false)
  const collapsed = !sidebarExpanded
  const visibleMainNav = mainNav.map((item) => {
    if (item.href === '/hormonios') return { ...item, name: tHormone('nav') }
    return item
  })
  const visibleMobileNav = mobileNav

  const handleLogout = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    startRouteProgressForHref('/login')
    router.push('/login')
  }

  const handleSidebarBlur = (event: FocusEvent<HTMLDivElement>) => {
    const nextFocus = event.relatedTarget
    if (!nextFocus || !event.currentTarget.contains(nextFocus as Node)) {
      setSidebarExpanded(false)
    }
  }

  return (
    <div className="min-h-screen flex flex-col md:flex-row relative z-10">
      <GlobalSpecialistBanner message={unseenSpecialistMessage} />
      {/* ── Sidebar desktop ── */}
      <div
        data-design="2.0"
        data-tier={tier}
        onMouseEnter={() => setSidebarExpanded(true)}
        onMouseLeave={() => setSidebarExpanded(false)}
        onFocusCapture={() => setSidebarExpanded(true)}
        onBlurCapture={handleSidebarBlur}
        className={cn(
          'hidden md:flex flex-col fixed inset-y-0 left-0 material-sidebar sidebar-shell-motion z-50 overflow-visible',
          collapsed ? 'w-[72px]' : 'w-64'
        )}
      >
        {/* Header */}
        <div className={cn('flex items-center', collapsed ? 'justify-center p-4' : 'justify-start p-5')}>
          <Link
            href="/hoje"
            onPointerEnter={() => router.prefetch('/hoje')}
            onFocus={() => router.prefetch('/hoje')}
            onTouchStart={() => router.prefetch('/hoje')}
            onClick={() => startRouteProgressForHref('/hoje')}
            className={cn(
              'flex items-center overflow-hidden transition-[gap] duration-[340ms] ease-[cubic-bezier(0.22,1,0.36,1)]',
              collapsed ? 'gap-0' : 'gap-3'
            )}
          >
            <div className="flex-shrink-0 flex items-center justify-center">
              <ApexySymbol size={32} priority />
            </div>
            <span
              className="sidebar-reveal-text text-xl font-syne font-extrabold text-text-primary tracking-[0.18em]"
              data-hidden={collapsed}
            >
              APEXY
            </span>
          </Link>
        </div>


        {/* Tier badge — visível só quando expanded; mostra "Lv.X · Tier" */}
        <div
          className={cn('sidebar-reveal-block px-5', collapsed ? 'pb-0' : 'pb-3')}
          data-hidden={collapsed}
        >
          <TierBadge tier={achievementTier} level={patientLevel} size="sm" />
        </div>

        <LayoutGroup id="patient-sidebar-nav">
        {/* Main nav */}
        <nav className="scrollbar-none flex-1 px-3 space-y-1 mt-1 overflow-y-auto">
          {visibleMainNav.map((item) => {
            const isCareRoute =
              item.href === '/especialistas' &&
              (pathname === '/especialistas' ||
                pathname.startsWith('/especialistas/') ||
                pathname.startsWith('/consulta/') ||
                pathname === '/agendar')
            const isActive =
              isCareRoute ||
              (item.href === '/meu-plano' || item.href === '/catalogo' || item.href === '/progresso' || item.href === '/conquistas'
                ? pathname === item.href || !!pathname?.startsWith(`${item.href}/`)
                : pathname === item.href)
            const tourKey = item.href.replace(/^\//, '')
            return (
              <PatientSidebarNavLink
                key={item.name}
                href={item.href}
                name={item.name}
                Icon={item.icon}
                isActive={isActive}
                collapsed={collapsed}
                tourKey={`nav-${tourKey}`}
              />
            )
          })}

          {/* Comunidade section */}
          {!collapsed ? (
            <div className="pt-5 pb-1">
              <p className="nav-section-label px-3.5">
                Comunidade
              </p>
            </div>
          ) : (
            <div className="nav-divider my-3 mx-2" />
          )}
          {communityNav.map((item) => {
            const isActive = pathname.startsWith(item.href)
            const tourKey = item.href.replace(/^\//, '')
            return (
              <PatientSidebarNavLink
                key={item.name}
                href={item.href}
                name={item.name}
                Icon={item.icon}
                isActive={isActive}
                collapsed={collapsed}
                tourKey={`nav-${tourKey}`}
              />
            )
          })}


          {/* Premium divider */}
          {!collapsed ? (
            <div className="pt-5 pb-1">
              <p className="nav-section-label px-3.5">
                Premium
              </p>
            </div>
          ) : (
            <div className="nav-divider my-3 mx-2" />
          )}

          {premiumNav
            .filter((item) => !item.gates || item.gates.includes(tier))
            .map((item) => {
            // Pra hrefs com hash/query, comparar só a parte do pathname.
            const itemPath = item.href.split(/[#?]/)[0]
            const isActive = pathname === itemPath
            const Icon = item.icon
            const showTierBadge = item.href === '/plano-profissional' && !item.badge
            return (
              <Link
                key={item.name}
                href={item.href}
                onPointerEnter={() => router.prefetch(item.href)}
                onFocus={() => router.prefetch(item.href)}
                onTouchStart={() => router.prefetch(item.href)}
                onClick={() => startRouteProgressForHref(item.href)}
                title={collapsed ? item.name : undefined}
                className={cn(
                  'nav-source-link text-[13.5px] tracking-normal transition-[padding,gap,background-color,color,box-shadow] duration-[340ms] ease-[cubic-bezier(0.22,1,0.36,1)]',
                  collapsed ? 'nav-source-link-collapsed justify-center px-2.5 gap-0' : 'px-3.5 gap-3',
                  isActive
                    ? 'nav-source-link-active'
                    : 'text-text-muted'
                )}
              >
                <Icon size={20} className={cn('flex-shrink-0', isActive && 'text-brand-primary')} />
                <>
                    <span className="sidebar-reveal-text flex-1" data-hidden={collapsed}>
                      {item.name}
                    </span>
                    {showTierBadge && (
                      <span className={cn(
                        'sidebar-reveal-text rounded-full border px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-[0.08em]',
                        TIER_PILL[tier].color
                      )} data-hidden={collapsed}>
                        {TIER_PILL[tier].label}
                      </span>
                    )}
                    {item.badge && (
                      <span
                        className="sidebar-reveal-text rounded-full border border-brand-primary/40 bg-brand-primary/15 text-brand-primary px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-[0.08em]"
                        data-hidden={collapsed}
                      >
                        {item.badge}
                      </span>
                    )}
                </>
              </Link>
            )
          })}
        </nav>

        {/* Bottom: Você + Aparência + Sair */}
        <div className="px-3 pb-4 space-y-1 border-t border-[var(--color-hairline)] pt-3">
          {tokensSlot && (
            <div className={cn('flex', collapsed ? 'justify-center' : 'px-3.5 py-1')}>
              {tokensSlot}
            </div>
          )}
          <Link
            href="/voce"
            onPointerEnter={() => router.prefetch('/voce')}
            onFocus={() => router.prefetch('/voce')}
            onTouchStart={() => router.prefetch('/voce')}
            onClick={() => startRouteProgressForHref('/voce')}
            title={collapsed ? 'Você' : undefined}
            data-tour="nav-voce"
            className={cn(
              'nav-source-link text-[13.5px] transition-[padding,gap,background-color,color,box-shadow] duration-[340ms] ease-[cubic-bezier(0.22,1,0.36,1)]',
              collapsed ? 'nav-source-link-collapsed justify-center px-2.5 gap-0' : 'px-3.5 gap-3',
              (pathname === '/voce' || pathname?.startsWith('/voce/')) && 'nav-source-link-active'
            )}
          >
            {(() => {
              const isActive = pathname === '/voce' || pathname?.startsWith('/voce/')
              return (
                <span
                  className={cn(
                    'flex-shrink-0 inline-flex items-center justify-center rounded-full overflow-hidden bg-[var(--material-control)] text-text-primary font-syne font-bold ring-1 transition-all duration-200',
                    isActive ? 'ring-brand-primary' : 'ring-[var(--color-hairline)]'
                  )}
                  style={{ width: 22, height: 22, fontSize: 10 }}
                  aria-hidden
                >
                  {avatarUrl ? (

                    <img
                      src={avatarUrl}
                      alt=""
                      className="w-full h-full object-cover"
                      loading="lazy"
                      decoding="async"
                    />
                  ) : (
                    <span className="leading-none">{initialsFromName(displayPatientName, 'V')}</span>
                  )}
                </span>
              )
            })()}
            <span className="sidebar-reveal-text" data-hidden={collapsed}>
              Você
            </span>
          </Link>

          <div className={cn('flex items-center', collapsed ? 'justify-center' : 'gap-2 px-1')}>
            <HelpMenu portal="patient" variant={collapsed ? 'icon-only' : 'sidebar-row'} />
          </div>

          <div className={cn('flex items-center', collapsed ? 'justify-center' : 'justify-between gap-2 px-3.5')}>
            <span className="sidebar-reveal-text text-[13.5px] text-text-muted" data-hidden={collapsed}>
              Aparência
            </span>
            <div className="flex items-center gap-1">
              <AccentToggleButton variant="ghost" placement="up" align="left" />
              <ThemeToggleButton variant="ghost" placement="up" align="left" />
            </div>
          </div>

          <button
            onClick={handleLogout}
            title={collapsed ? 'Sair' : undefined}
            className={cn(
              'w-full flex items-center min-h-[42px] rounded-[12px] transition-[padding,gap,background-color,color] duration-[340ms] ease-[cubic-bezier(0.22,1,0.36,1)] font-syne text-sm font-semibold text-brand-red/70 hover:bg-brand-red/10 hover:text-brand-red',
              collapsed ? 'justify-center px-2.5 gap-0' : 'px-3.5 gap-3'
            )}
          >
            <LogOut size={20} className="flex-shrink-0" />
            <span className="sidebar-reveal-text" data-hidden={collapsed}>
              Sair
            </span>
          </button>
        </div>
        </LayoutGroup>
      </div>

      {/* ── Main content ── */}
      <main className="flex-1 w-full pb-[calc(env(safe-area-inset-bottom)+7.25rem)] md:pb-0 md:pl-[72px]">
        {tokensSlot && (
          <div
            className="md:hidden fixed left-3 z-40 pointer-events-none"
            style={{
              // Acima do mobile bottom nav (~64px + safe area + gap 24px)
              bottom: 'max(5.5rem, calc(env(safe-area-inset-bottom) + 4.5rem))',
            }}
          >
            <div className="pointer-events-auto">{tokensSlot}</div>
          </div>
        )}
        {children}
      </main>

      {/* ── Mobile bottom nav (5 essenciais) ── */}
      <LayoutGroup id="patient-bottom-nav">
        <div
          data-design="2.0"
          className="md:hidden fixed left-4 right-4 material-bar rounded-[22px] flex justify-around p-1.5 z-50"
          style={{ bottom: 'max(1rem, env(safe-area-inset-bottom))' }}
        >
          {visibleMobileNav.map((item) => {
            const isActive =
              item.href === '/meu-plano' || item.href === '/catalogo' || item.href === '/voce' || item.href === '/criar'
                ? pathname === item.href || !!pathname?.startsWith(`${item.href}/`)
                : pathname === item.href
            const Icon = item.icon
            const tourKey = item.href.replace(/^\//, '')
            // No slot "Você", troca o ícone User pela foto de perfil do paciente.
            // Fallback: iniciais quando não há avatar_url.
            const isVoceSlot = item.href === '/voce'
            return (
              <motion.div key={item.name} whileTap={tapScale} className="flex-1">
                <Link
                  href={item.href}
                  data-tour={`nav-${tourKey}`}
                  aria-current={isActive ? 'page' : undefined}
                  onPointerEnter={() => router.prefetch(item.href)}
                  onFocus={() => router.prefetch(item.href)}
                  onTouchStart={() => router.prefetch(item.href)}
                  onClick={() => startRouteProgressForHref(item.href)}
                  className="flex flex-col items-center p-2 relative w-full min-h-[52px]"
                >
                  {isActive && (
                    <motion.div
                      layoutId="bottom-nav-pill"
                      className="absolute inset-0 rounded-[16px] bg-[var(--material-active)]"
                      transition={springLayout}
                    />
                  )}
                  {isVoceSlot ? (
                    <span
                      className={cn(
                        'relative z-10 inline-flex items-center justify-center rounded-full overflow-hidden bg-[var(--material-control)] text-text-primary font-syne font-bold text-[10px] ring-1 transition-all duration-200',
                        isActive ? 'ring-brand-primary' : 'ring-[var(--color-hairline)]'
                      )}
                      style={{ width: 22, height: 22 }}
                      aria-hidden
                    >
                      {avatarUrl ? (

                        <img
                          src={avatarUrl}
                          alt=""
                          className="w-full h-full object-cover"
                          loading="lazy"
                          decoding="async"
                        />
                      ) : (
                        <span className="leading-none">{initialsFromName(displayPatientName, 'V')}</span>
                      )}
                    </span>
                  ) : (
                    <Icon size={20} className={cn('relative z-10 transition-colors duration-200', isActive ? 'text-brand-primary' : 'text-text-muted')} />
                  )}
                  <span
                    className={cn(
                      'text-[10px] mt-0.5 relative z-10 font-syne font-semibold tracking-normal transition-colors duration-200',
                      isActive ? 'text-text-primary' : 'text-text-muted'
                    )}
                  >
                    {item.name}
                  </span>
                </Link>
              </motion.div>
            )
          })}
        </div>
      </LayoutGroup>

      <ApexFab />
      <ApexToastHost />
    </div>
  )
}
