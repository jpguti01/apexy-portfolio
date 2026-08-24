import Link from 'next/link'
import { ArrowRight, Trophy } from 'lucide-react'
import { ApexyIconBadge } from '@/components/brand/apexy-icon-badge'

interface Item {
  id: string
  title: string | null
  duration_min: number | null
  completed_at: string
}

interface Props {
  items: Item[]
}

export function RecentCompletionsCard({ items }: Props) {
  if (items.length === 0) {
    return (
      <div className="apex-card relative isolate overflow-hidden p-4">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10"
          style={{
            background:
              'radial-gradient(circle at 18% 0%, rgba(212,175,95,0.13), transparent 38%)',
          }}
        />
        <div className="mb-3 flex items-center gap-2">
          <ApexyIconBadge icon={Trophy} tone="gold" size="sm" />
          <h3 className="font-syne text-sm font-bold text-text-primary">Treinos recentes</h3>
        </div>
        <p className="text-xs leading-relaxed text-text-muted">
          Quando concluir a primeira sessão, ela aparece aqui com duração e histórico rápido.
        </p>
        <Link
          href="/treino"
          className="group mt-4 inline-flex w-full items-center justify-between rounded-input border border-white/10 bg-white/[0.04] px-3 py-2 text-xs font-semibold text-text-primary transition-colors hover:bg-white/[0.07]"
        >
          Abrir treino de hoje
          <ArrowRight size={12} className="text-brand-primary transition-transform group-hover:translate-x-0.5" />
        </Link>
      </div>
    )
  }

  return (
    <div className="apex-card p-4">
      <h3 className="mb-3 flex items-center gap-2 font-syne text-sm font-bold text-text-primary">
        <ApexyIconBadge icon={Trophy} tone="gold" size="xs" active />
        Treinos recentes
      </h3>
      <ul className="space-y-2">
        {items.slice(0, 3).map((item) => {
          const date = new Date(item.completed_at).toLocaleDateString('pt-BR', {
            day: '2-digit',
            month: 'short',
          })
          return (
            <li key={item.id} className="flex items-center justify-between gap-3 rounded-input border border-white/[0.06] bg-white/[0.025] px-3 py-2 text-xs">
              <span className="min-w-0 flex-1 truncate text-text-primary">
                {item.title ?? 'Treino concluído'}
              </span>
              <span className="shrink-0 font-mono text-text-faint">
                {item.duration_min ? `${item.duration_min} min` : date}
              </span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
