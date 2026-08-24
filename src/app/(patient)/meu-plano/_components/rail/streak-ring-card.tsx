import Link from 'next/link'
import { Flame } from 'lucide-react'

interface Props {
  streak: number
  tier: string
}

export function StreakRingCard({ streak, tier }: Props) {
  return (
    <Link
      href="/conquistas"
      className="apex-card p-4 block hover:opacity-95 transition"
    >
      <h3 className="font-syne text-sm font-bold mb-3 flex items-center gap-2">
        <Flame size={14} className="text-brand-orange" />
        Streak
      </h3>
      <div className="flex items-baseline gap-2 mb-1">
        <span className="text-3xl font-syne font-black">{streak}</span>
        <span className="text-xs text-text-muted">
          {streak === 1 ? 'dia' : 'dias'}
        </span>
      </div>
      <p className="text-[11px] text-text-faint capitalize">Tier: {tier}</p>
    </Link>
  )
}
