// src/app/(patient)/conquistas/tokens/_components/token-ledger-table.tsx
//
// Tabela read-only do ledger de tokens. Render server-side. Cada linha é
// uma transaction com:
//   - Data formatada PT-BR (DD/MM HH:mm) — mais útil que ISO completo
//   - Razão humanizada (REASON_LABELS abaixo cobre os 15 enums)
//   - Delta com sinal e cor (verde para +, muted para -, neutro para 0)
//
// Acessibilidade: usa <table> com <thead>/<tbody>, scope="col" nas <th>.
// Números em tabular-nums pra alinhamento.

import { Plus, Minus, type LucideIcon } from 'lucide-react'

export interface LedgerRow {
  id: string
  created_at: string
  reason: string
  delta: number
}

export const REASON_LABELS: Record<string, string> = {
  welcome_bonus: 'Bônus de boas-vindas',
  checkin: 'Check-in diário',
  comment: 'Comentou em conteúdo',
  meal_done: 'Marcou refeição feita',
  publish_recipe: 'Publicou receita',
  publish_workout: 'Publicou treino',
  share_conquest_clicked: 'Conquista compartilhada (clique externo)',
  share_publication_clicked: 'Publicação compartilhada (clique externo)',
  publication_saves_10x: '10 saves na sua publicação',
  spend_nutri_msg: 'Mensagem extra com a Nutri',
  spend_plan_regen: 'Regeneração de plano',
  spend_photo_meal: 'Análise de foto',
  monthly_cap_blocked: '(Cap mensal atingido)',
  admin_grant: 'Concessão administrativa',
  admin_revoke: 'Revogação administrativa',
}

export function humanizeReason(reason: string): string {
  return REASON_LABELS[reason] ?? reason
}

export function formatLedgerDate(iso: string): string {
  const d = new Date(iso)
  // Renderizar com Intl em pt-BR para evitar bugs de fuso em prod.
  const date = d.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
  })
  const time = d.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  })
  return `${date} ${time}`
}

interface DeltaCellProps {
  delta: number
}

function DeltaCell({ delta }: DeltaCellProps) {
  const sign = delta > 0 ? '+' : delta < 0 ? '-' : ''
  const abs = Math.abs(delta)
  const color =
    delta > 0
      ? 'text-brand-teal'
      : delta < 0
        ? 'text-text-muted'
        : 'text-text-faint'
  const Icon: LucideIcon | null = delta > 0 ? Plus : delta < 0 ? Minus : null
  return (
    <span className={`inline-flex items-center gap-1 tabular-nums ${color}`}>
      {Icon && <Icon size={12} aria-hidden="true" />}
      <span aria-label={delta > 0 ? `mais ${abs}` : delta < 0 ? `menos ${abs}` : '0'}>
        {sign}
        {abs}
      </span>
    </span>
  )
}

interface Props {
  rows: LedgerRow[]
}

export function TokenLedgerTable({ rows }: Props) {
  if (!rows.length) {
    return (
      <div className="apex-card p-6 text-center text-sm text-text-muted">
        Sem movimentações ainda. Faça um check-in, publique uma receita ou
        marque uma refeição feita pra começar a ganhar tokens.
      </div>
    )
  }

  return (
    <div className="apex-card overflow-hidden">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-[var(--color-border)]">
            <th
              scope="col"
              className="px-4 py-2.5 font-syne text-[10px] font-bold uppercase tracking-[0.14em] text-text-muted"
            >
              Data
            </th>
            <th
              scope="col"
              className="px-4 py-2.5 font-syne text-[10px] font-bold uppercase tracking-[0.14em] text-text-muted"
            >
              Razão
            </th>
            <th
              scope="col"
              className="px-4 py-2.5 font-syne text-[10px] font-bold uppercase tracking-[0.14em] text-text-muted text-right"
            >
              Delta
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, idx) => (
            <tr
              key={row.id}
              className={
                idx === rows.length - 1
                  ? ''
                  : 'border-b border-[var(--color-border)]'
              }
            >
              <td className="px-4 py-2.5 text-xs tabular-nums text-text-muted">
                {formatLedgerDate(row.created_at)}
              </td>
              <td className="px-4 py-2.5 text-xs text-text-primary">
                {humanizeReason(row.reason)}
              </td>
              <td className="px-4 py-2.5 text-right text-sm font-semibold">
                <DeltaCell delta={row.delta} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
