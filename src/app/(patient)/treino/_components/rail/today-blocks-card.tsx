import Link from 'next/link'
import { CheckCircle2, Circle, Dumbbell, ArrowRight } from 'lucide-react'
import { ApexyIconBadge } from '@/components/brand/apexy-icon-badge'

interface Block {
  id: string
  name: string
  done: boolean
}

interface Props {
  blocks: Block[]
}

export function TodayBlocksCard({ blocks }: Props) {
  if (blocks.length === 0) {
    return (
      <div className="apex-card relative isolate overflow-hidden p-4">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10"
          style={{
            background:
              'radial-gradient(circle at 15% 0%, rgb(var(--color-primary-rgb) / 0.1), transparent 36%)',
          }}
        />
        <ApexyIconBadge icon={Dumbbell} tone="lime" size="sm" active />
        <h3 className="mb-1 mt-3 font-syne text-sm font-bold text-text-primary">Treino de hoje</h3>
        <p className="text-xs leading-relaxed text-text-muted">
          Nenhum treino planejado para hoje. Escolha uma rotina curta ou abra sua semana para ajustar o plano.
        </p>
        <Link
          href="/catalogo/treinos"
          className="group mt-4 inline-flex w-full items-center justify-between rounded-input bg-brand-primary px-3 py-2 text-xs font-semibold text-on-primary"
        >
          Ver treinos do catálogo
          <ArrowRight size={12} className="transition-transform group-hover:translate-x-0.5" />
        </Link>
      </div>
    )
  }

  const done = blocks.filter((b) => b.done).length
  const progress = Math.round((done / blocks.length) * 100)

  return (
    <div className="apex-card p-4">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ApexyIconBadge icon={Dumbbell} tone="lime" size="xs" active={progress === 100} />
          <h3 className="font-syne text-sm font-bold text-text-primary">Treino de hoje</h3>
        </div>
        <span className="rounded-full border border-white/10 bg-white/[0.03] px-2 py-0.5 text-[10px] text-text-muted">
          {done}/{blocks.length}
        </span>
      </div>
      <div className="mb-3 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
        <div
          className="h-full rounded-full bg-brand-primary shadow-[0_0_14px_rgb(var(--color-primary-rgb)/0.4)] transition-all"
          style={{ width: `${progress}%` }}
        />
      </div>
      <ul className="space-y-1.5">
        {blocks.slice(0, 3).map((block) => {
          const Icon = block.done ? CheckCircle2 : Circle
          return (
            <li key={block.id} className="flex items-center gap-2 text-xs">
              <Icon
                size={12}
                className={block.done ? 'text-brand-primary' : 'text-text-faint'}
              />
              <span
                className={
                  block.done
                    ? 'truncate text-text-muted line-through'
                    : 'truncate text-text-primary'
                }
              >
                {block.name}
              </span>
            </li>
          )
        })}
        {blocks.length > 3 && (
          <li className="pl-5 text-[10px] text-text-faint">
            +{blocks.length - 3} blocos na sessão
          </li>
        )}
      </ul>
    </div>
  )
}
