import Link from 'next/link'
import { Watch, ArrowRight } from 'lucide-react'
import { PrimaryPanel } from './primary-panel'

export function WearableCTAPanel() {
  return (
    <PrimaryPanel className="!p-4">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-brand-primary/10 text-brand-primary">
          <Watch size={18} />
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-syne text-sm font-bold text-text-primary">
            Conecte seu wearable
          </p>
          <p className="text-xs text-text-muted leading-snug">
            Apple Watch, Garmin, Oura ou Fitbit — vitais aparecem aqui.
          </p>
        </div>
        <Link
          href="/conta/wearables"
          className="inline-flex items-center gap-1 rounded-full border border-[var(--color-border)] px-3 py-1.5 text-xs font-semibold text-text-primary hover:border-brand-primary/40 hover:text-brand-primary transition-colors"
        >
          Conectar <ArrowRight size={12} />
        </Link>
      </div>
    </PrimaryPanel>
  )
}
