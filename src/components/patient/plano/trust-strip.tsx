import { ShieldCheck, Lock, Repeat, BadgeCheck } from 'lucide-react'

const ITEMS = [
  { icon: BadgeCheck, label: 'Garantia de 7 dias — devolvemos 100%' },
  { icon: ShieldCheck, label: 'PIX, boleto e cartão com provedor seguro' },
  { icon: Repeat, label: 'Sem fidelidade — cancele quando quiser' },
  { icon: Lock, label: 'Dados protegidos (LGPD)' },
]

export function TrustStrip() {
  return (
    <div className="rounded-card border border-[var(--color-hairline)] bg-[var(--color-bg2)]/40 px-5 py-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
      {ITEMS.map(({ icon: Icon, label }) => (
        <div key={label} className="flex items-center gap-2.5 text-xs text-text-muted">
          <Icon size={14} className="text-brand-primary shrink-0" />
          <span>{label}</span>
        </div>
      ))}
    </div>
  )
}
