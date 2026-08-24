import { Sparkles } from 'lucide-react'
import { cn } from '@/lib/utils'

interface Props {
  /** Texto do insight. Null = não renderiza. */
  content: string | null
  className?: string
  /** Variant compacta usa ícone menor + spacing reduzido. */
  variant?: 'default' | 'compact'
}

/**
 * Renderiza um insight do Apex como uma linha discreta com ícone.
 * Quando content é null, não renderiza nada (UI degrada graciosamente).
 */
export function ApexInsight({ content, className, variant = 'default' }: Props) {
  if (!content) return null

  return (
    <div
      className={cn(
        'flex items-start gap-1.5 text-text-muted',
        variant === 'compact' ? 'text-[11px]' : 'text-xs',
        className,
      )}
    >
      <Sparkles
        size={variant === 'compact' ? 11 : 12}
        className="text-brand-primary flex-shrink-0 mt-0.5"
        aria-hidden="true"
      />
      <p className="leading-snug">{content}</p>
    </div>
  )
}
