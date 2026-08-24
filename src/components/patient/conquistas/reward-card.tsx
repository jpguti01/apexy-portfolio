'use client'

import { Gift, Tag, Coins, Crown, Award, Package } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface Reward {
  id: string
  reward_type: string
  reward_payload: Record<string, unknown>
  status: string
  granted_at: string | null
  expires_at: string | null
  external_ref: string | null
  created_at: string
}

interface Props {
  reward: Reward
  onAction?: (reward: Reward) => void
}

const TYPE_META: Record<string, { icon: React.ComponentType<{ size?: number }>; label: string; tone: string }> = {
  pro_days:     { icon: Crown,   label: 'Plano Pro',           tone: 'text-amber-300 bg-amber-500/15' },
  coupon:       { icon: Tag,     label: 'Cupom de desconto',   tone: 'text-brand-primary bg-brand-primary-soft-15' },
  tokens:       { icon: Coins,   label: 'Tokens IA',           tone: 'text-violet-300 bg-violet-500/15' },
  cosmetic:     { icon: Award,   label: 'Cosmético exclusivo', tone: 'text-pink-300 bg-pink-500/15' },
  public_badge: { icon: Award,   label: 'Selo público',        tone: 'text-brand-primary bg-brand-primary-soft-15' },
  physical:     { icon: Package, label: 'Brinde físico',       tone: 'text-orange-300 bg-orange-500/15' },
  bundle:       { icon: Gift,    label: 'Pacote',              tone: 'text-brand-primary bg-brand-primary/15' },
}

export function RewardCard({ reward, onAction }: Props) {
  const meta = TYPE_META[reward.reward_type] ?? TYPE_META.bundle
  const Icon = meta.icon
  const isPending = reward.status === 'pending' || reward.status === 'pending_shipping'
  const isExpired = !!reward.expires_at && new Date(reward.expires_at) < new Date()

  return (
    <div className={cn(
      'bg-app-bg2 border rounded-cardLg p-4 flex items-start gap-3',
      isPending ? 'border-brand-primary/40' : 'border-border-subtle',
      isExpired && 'opacity-50'
    )}>
      <div className={cn('p-2.5 rounded-xl flex-shrink-0', meta.tone)}>
        <Icon size={22} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-syne text-sm font-bold text-text-primary">{meta.label}</p>
        <p className="text-xs text-text-muted mt-0.5">{summarize(reward)}</p>
        {reward.external_ref && (
          <code className="inline-block mt-1.5 px-2 py-0.5 bg-app-bg3 text-xs font-mono rounded text-brand-primary">
            {reward.external_ref}
          </code>
        )}
        {reward.expires_at && !isExpired && (
          <p className="text-[10px] text-text-muted mt-1">
            Expira em {new Date(reward.expires_at).toLocaleDateString('pt-BR')}
          </p>
        )}
        {isExpired && (
          <p className="text-[10px] text-brand-red mt-1">Expirado</p>
        )}
      </div>
      {isPending && onAction && (
        <button
          onClick={() => onAction(reward)}
          className="bg-brand-primary text-on-primary font-syne text-xs font-bold px-4 py-2 rounded-card hover:opacity-90 flex-shrink-0"
        >
          Resgatar
        </button>
      )}
    </div>
  )
}

function summarize(r: Reward): string {
  const p = r.reward_payload
  switch (r.reward_type) {
    case 'pro_days': return `${p.value} dias de Plano Pro grátis`
    case 'coupon':   return `${p.percentage}% off em consultas`
    case 'tokens':   return `+${p.value} tokens IA`
    case 'cosmetic': return `Item: ${p.id}`
    case 'public_badge': return `Selo "${p.id}" no perfil público`
    case 'physical': return `Brinde: ${p.sku} — Fase 5 implementa envio`
    case 'bundle': {
      const items = p.items as Array<Record<string, unknown>> | undefined
      return `Pacote com ${items?.length ?? 0} itens`
    }
    default: return ''
  }
}
