import { computeTimeOfDayPalette } from '@/lib/cockpit/time-of-day-palette'
import { AmbientParticles } from './ambient-particles'
import { CursorAwareHalo } from './cursor-aware-halo'

interface Props {
  children: React.ReactNode
  streakDays?: number
}

export function CockpitCanvas({ children, streakDays = 0 }: Props) {
  const palette = computeTimeOfDayPalette()
  const hour = new Date().getHours()

  const particleCount = Math.min(50, 20 + Math.max(0, streakDays))
  const speedMultiplier = hour < 11 ? 1.2 : hour < 18 ? 1.0 : 0.7

  // Canvas bg lê var(--color-bg) — acompanha tema (dark-gray / black / super-black /
  // white / light-gray / etc). Time-of-day storytelling fica nas auroras (orb interno
  // + cockpit-accent), não no fundo.
  const style = {
    '--cockpit-accent': palette.accent,
    '--cockpit-aurora-primary': palette.auroraPrimary,
    '--cockpit-aurora-secondary': palette.auroraSecondary,
    background: 'var(--color-bg)',
  } as React.CSSProperties

  return (
    <div
      data-cockpit-active="true"
      data-design="2.0"
      className="hidden md:block w-full -ml-6 pl-6 pb-4 relative"
      style={style}
    >
      <AmbientParticles particleCount={particleCount} speedMultiplier={speedMultiplier} />
      <CursorAwareHalo />
      <div className="relative" style={{ zIndex: 1 }}>
        {children}
      </div>
    </div>
  )
}
