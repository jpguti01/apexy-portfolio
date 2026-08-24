'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { RewardCard, type Reward } from '@/components/patient/conquistas/reward-card'
import { RewardClaimDialog } from '@/components/patient/conquistas/reward-claim-dialog'

interface Props {
  rewards: Reward[]
}

export function RecompensasView({ rewards }: Props) {
  const router = useRouter()
  const [claimingReward, setClaimingReward] = useState<Reward | null>(null)

  const now = new Date()
  const pending = rewards.filter(r => r.status === 'pending' || r.status === 'pending_shipping')
  const active = rewards.filter(r => r.status === 'granted' && (!r.expires_at || new Date(r.expires_at) > now))
  const history = rewards.filter(r => r.status === 'granted' && !!r.expires_at && new Date(r.expires_at) <= now)
  const failed = rewards.filter(r => r.status === 'failed' || r.status === 'expired' || r.status === 'revoked')

  const handleAction = (reward: Reward) => {
    if (reward.status === 'pending' && reward.reward_type === 'physical') {
      setClaimingReward(reward)
    }
    // Outros tipos com pending são raros — vão direto granted no engine.
  }

  return (
    <>
      {pending.length > 0 && (
        <Section title="Disponíveis pra resgatar" count={pending.length}>
          {pending.map(r => <RewardCard key={r.id} reward={r} onAction={handleAction} />)}
        </Section>
      )}

      {active.length > 0 && (
        <Section title="Ativas" count={active.length}>
          {active.map(r => <RewardCard key={r.id} reward={r} />)}
        </Section>
      )}

      {history.length > 0 && (
        <Section title="Histórico" count={history.length}>
          {history.map(r => <RewardCard key={r.id} reward={r} />)}
        </Section>
      )}

      {failed.length > 0 && (
        <Section title="Outras" count={failed.length}>
          {failed.map(r => <RewardCard key={r.id} reward={r} />)}
        </Section>
      )}

      {rewards.length === 0 && (
        <div className="bg-app-bg2 border border-border-subtle rounded-cardLg p-8 text-center">
          <p className="text-sm text-text-primary font-semibold">Nenhuma recompensa ainda.</p>
          <p className="text-xs text-text-muted mt-1.5">
            Desbloqueie conquistas e suba de tier pra ganhar dias Pro, cupons, tokens e cosméticos.
          </p>
        </div>
      )}

      <RewardClaimDialog
        open={claimingReward !== null}
        rewardId={claimingReward?.id ?? null}
        sku={(claimingReward?.reward_payload as { sku?: string } | undefined)?.sku ?? null}
        onClose={() => setClaimingReward(null)}
        onSubmitted={() => router.refresh()}
      />
    </>
  )
}

function Section({ title, count, children }: { title: string; count: number; children: React.ReactNode }) {
  return (
    <div className="mb-8">
      <p className="font-syne text-[10px] font-bold tracking-[0.2em] uppercase text-text-muted mb-3">
        {title} · {count}
      </p>
      <div className="space-y-2">{children}</div>
    </div>
  )
}
