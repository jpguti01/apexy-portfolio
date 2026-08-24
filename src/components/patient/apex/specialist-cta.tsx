import Link from 'next/link'
import { Stethoscope, ArrowRight } from 'lucide-react'

export function SpecialistCta() {
  return (
    <Link
      href="/plano-profissional?from=apex-specialist"
      className="group block rounded-2xl border border-amber-400/30 bg-gradient-to-br from-amber-400/10 via-amber-400/5 to-transparent p-4 transition-all hover:border-amber-400/50"
    >
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-amber-400/20">
          <Stethoscope size={18} className="text-amber-300" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-syne text-sm font-extrabold text-text-primary leading-tight">
            Falar com especialista
          </p>
          <p className="mt-0.5 text-xs text-text-muted leading-tight">
            Dúvida maior? Profissional real responde.
          </p>
        </div>
        <ArrowRight
          size={14}
          className="text-text-muted group-hover:translate-x-0.5 group-hover:text-amber-300 transition-all"
        />
      </div>
    </Link>
  )
}
