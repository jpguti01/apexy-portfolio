import Link from 'next/link'
import { Crown, Medal, ChevronRight } from 'lucide-react'

export interface MiniRankRow {
  user_id: string
  name: string
  avatar_url: string | null
  count: number
  isMe: boolean
}

function getInitials(name: string): string {
  return name.split(' ').filter(Boolean).map(w => w[0]).join('').slice(0, 2).toUpperCase() || 'A'
}

export function RankingMini({ top, periodLabel }: { top: MiniRankRow[]; periodLabel: string }) {
  if (top.length === 0) return null

  return (
    <Link
      href="/voce/ranking"
      className="block bg-[var(--material-card)] border border-[var(--color-border)] rounded-2xl p-4 mb-3 hover:bg-[var(--material-control)] transition-colors"
    >
      <div className="flex items-center justify-between mb-3">
        <div>
          <p className="font-syne text-[10px] tracking-[0.18em] uppercase text-brand-primary/80 font-bold">
            Ranking · {periodLabel}
          </p>
          <p className="font-syne text-sm font-bold text-text-primary mt-0.5">Top entre amigos</p>
        </div>
        <ChevronRight size={16} className="text-text-muted" />
      </div>

      <div className="space-y-2">
        {top.slice(0, 3).map((r, i) => (
          <div key={r.user_id} className="flex items-center gap-2.5">
            {i === 0 ? (
              <div className="w-7 h-7 rounded-full bg-gradient-to-br from-yellow-400 to-orange-500 flex items-center justify-center flex-shrink-0">
                <Crown size={11} className="text-[#070B14]" />
              </div>
            ) : i === 1 ? (
              <div className="w-7 h-7 rounded-full bg-gradient-to-br from-slate-300 to-slate-500 flex items-center justify-center flex-shrink-0">
                <Medal size={11} className="text-[#070B14]" />
              </div>
            ) : (
              <div className="w-7 h-7 rounded-full bg-gradient-to-br from-orange-400 to-orange-700 flex items-center justify-center flex-shrink-0">
                <Medal size={11} className="text-[#070B14]" />
              </div>
            )}
            {r.avatar_url ? (

              <img
                src={r.avatar_url}
                alt={`Foto de ${r.name}`}
                className="w-8 h-8 rounded-full object-cover border border-[var(--color-border)] flex-shrink-0"
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-brand-primary-soft-10 border border-brand-primary-soft-30 flex items-center justify-center flex-shrink-0">
                <span className="font-syne font-extrabold text-brand-primary text-[10px]">
                  {getInitials(r.name)}
                </span>
              </div>
            )}
            <p className={'flex-1 min-w-0 text-[13px] truncate ' + (r.isMe ? 'text-brand-primary font-semibold' : 'text-text-primary font-medium')}>
              {r.name}{r.isMe && ' · você'}
            </p>
            <p className="font-syne text-sm font-extrabold text-text-primary numeric flex-shrink-0">
              {r.count}
            </p>
          </div>
        ))}
      </div>
    </Link>
  )
}
