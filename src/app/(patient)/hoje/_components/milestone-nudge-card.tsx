'use client'

// src/app/(patient)/hoje/_components/milestone-nudge-card.tsx
//
// Cartão "nudge" que aparece em /hoje quando o paciente está perto de
// fechar um milestone (≥ 80% e ainda não conquistado). Surface o milestone
// de maior prioridade (referrals Pro > saves > active referrals > publishing
// streak) — só um cartão por vez, e somente se houver algum candidato.
//
// Decisões:
//   - Render condicional: retorna null se nada está perto, evitando
//     ocupar espaço vazio em /hoje.
//   - Server fetcha progresses; este componente é client porque queremos a
//     interação do Link com hover/active. O cálculo é pure server data.
//   - Texto: "Falta {X} pra ganhar {reward}" — mensagem direta, foca no que
//     falta em vez do progresso atual (mais motivacional perto da conquista).

import Link from 'next/link'
import { Sparkles } from 'lucide-react'
import type { MilestoneProgress } from '@/lib/tokens/progress'
import type { MilestoneCode } from '@/lib/tokens/types'

const PRIORITY: MilestoneCode[] = [
  'one_pro_referral',
  'pub_100_saves',
  'three_active_referrals',
  'four_weeks_publishing',
]

const REWARD_LABEL: Record<MilestoneProgress['reward_kind'], (n: number) => string> = {
  pro_days: (n: number) => `${n} ${n === 1 ? 'dia' : 'dias'} Pro grátis`,
  marketplace_coupon: (n: number) => `${n}% off em consulta`,
}

const NEEDED_NOUN: Record<MilestoneCode, (remaining: number) => string> = {
  one_pro_referral: () => 'que 1 amigo indicado vire Pro',
  pub_100_saves: (r) => `${r} ${r === 1 ? 'save' : 'saves'} numa publicação`,
  three_active_referrals: (r) =>
    `${r} ${r === 1 ? 'amigo ativo' : 'amigos ativos'}`,
  four_weeks_publishing: (r) =>
    `${r} ${r === 1 ? 'semana' : 'semanas'} publicando 2× ou mais`,
}

interface Props {
  progresses: MilestoneProgress[]
}

export function pickNudge(
  progresses: MilestoneProgress[]
): MilestoneProgress | null {
  const eligible = progresses.filter((p) => !p.unlocked && p.pct >= 80)
  if (!eligible.length) return null
  // Pega o de maior prioridade (índice menor em PRIORITY)
  let chosen: MilestoneProgress | null = null
  let chosenIdx = PRIORITY.length
  for (const p of eligible) {
    const idx = PRIORITY.indexOf(p.code)
    if (idx === -1) continue
    if (idx < chosenIdx) {
      chosen = p
      chosenIdx = idx
    }
  }
  return chosen
}

export function MilestoneNudgeCard({ progresses }: Props) {
  const chosen = pickNudge(progresses)
  if (!chosen) return null

  const remaining = Math.max(chosen.target - chosen.current, 1)
  const needed = NEEDED_NOUN[chosen.code](remaining)
  const reward = REWARD_LABEL[chosen.reward_kind](chosen.reward_value)

  return (
    <Link
      href="/conquistas/marcos"
      aria-label={`Quase lá: falta ${needed} pra ganhar ${reward}`}
      className="apex-card apex-card-interactive flex items-start gap-3 border-brand-primary/25 bg-brand-primary/[0.06] p-4"
    >
      <div className="apex-icon-tile flex-shrink-0">
        <Sparkles size={18} className="text-brand-primary" aria-hidden="true" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="font-syne text-[10px] font-bold tracking-[0.14em] uppercase text-brand-primary">
          Quase lá
        </p>
        <p className="mt-1 text-sm text-text-primary leading-snug">
          Falta <span className="font-semibold tabular-nums">{needed}</span> pra
          ganhar{' '}
          <span className="font-semibold text-brand-primary">{reward}</span>.
        </p>
      </div>
    </Link>
  )
}
