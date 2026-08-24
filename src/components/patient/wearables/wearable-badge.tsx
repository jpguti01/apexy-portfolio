import { Activity, PencilLine } from 'lucide-react'
import { formatProviderName } from '@/lib/wearables/providers'
import { cn } from '@/lib/utils'

interface Props {
  /** Slug do provider (apple_health, etc). Null = manual edit. */
  provider: string | null
  /** True quando paciente editou manualmente após o wearable preencher. */
  edited?: boolean
  className?: string
}

/**
 * Badge inline mini que mostra origem do dado.
 * - Quando provider presente: "via Apple Watch" + ícone Activity
 * - Quando edited=true: "editado por você" + ícone PencilLine
 * - Quando provider=null e !edited: não renderiza nada
 */
export function WearableBadge({ provider, edited, className }: Props) {
  if (!provider && !edited) return null

  const label = edited ? 'editado por você' : `via ${formatProviderName(provider)}`
  const Icon = edited ? PencilLine : Activity

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 text-[10px] text-text-faint',
        className,
      )}
    >
      <Icon size={10} className={edited ? 'text-text-muted' : 'text-brand-primary'} aria-hidden="true" />
      {label}
    </span>
  )
}
