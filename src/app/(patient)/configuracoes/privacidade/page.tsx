import Link from 'next/link'
import { ArrowLeft, AlertTriangle, ExternalLink } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { requireUser } from '@/lib/auth/require'
import { LEGAL_CONFIG } from '@/lib/legal/config'
import { ConsentList } from '@/components/patient/privacy-revoke-client'

type ConsentRecord = {
  id: string
  user_id: string
  document_type: string
  document_version: string
  terms_accepted: Record<string, unknown>
  ip_address: string | null
  user_agent: string | null
  accepted_at: string
  revoked_at: string | null
}

export const dynamic = 'force-dynamic'

export default async function PrivacidadePage() {
  await requireUser()

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const { data: records } = await supabase
    .from('consent_records')
    .select('id, user_id, document_type, document_version, terms_accepted, ip_address, user_agent, accepted_at, revoked_at')
    .eq('user_id', user!.id)
    .order('accepted_at', { ascending: false })

  const consentRecords = (records ?? []) as ConsentRecord[]

  return (
    <div data-design="2.0" className="pb-40">
      <div className="sticky top-0 z-30 backdrop-blur-md bg-app-glass border-b border-[var(--color-hairline)]">
        <div className="max-w-2xl mx-auto px-5 py-3 flex items-center gap-2">
          <Link
            href="/conta"
            className="w-9 h-9 -ml-2 rounded-full hover:bg-[var(--material-active)] flex items-center justify-center text-text-muted hover:text-text-primary transition-colors"
            aria-label="Voltar"
          >
            <ArrowLeft size={18} />
          </Link>
          <h1 className="font-syne text-base font-bold text-text-primary">
            Privacidade &amp; Consentimentos
          </h1>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-5 pt-5 space-y-5">
        {/* Banner de aviso */}
        <div className="bg-brand-orange/10 border border-brand-orange/30 rounded-card p-4 flex gap-3">
          <AlertTriangle size={18} className="text-brand-orange flex-shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="text-sm font-syne font-semibold text-brand-orange">
              Atenção antes de revogar
            </p>
            <p className="text-xs text-text-primary leading-relaxed">
              Revogar um consentimento pode interromper funcionalidades que dependem dele,
              como geração automática de plano alimentar, atendimento personalizado via WhatsApp
              e acompanhamento de composição corporal pelo seu especialista.
            </p>
            <p className="text-xs text-text-muted leading-relaxed">
              Conforme o <span className="font-semibold">art. 8º §5º da LGPD</span>, a revogação
              não afeta a licitude dos tratamentos de dados realizados anteriormente com base
              no consentimento.
            </p>
          </div>
        </div>

        {/* Lista de consentimentos */}
        <div className="space-y-2">
          <p className="font-syne text-[10px] font-bold tracking-[0.14em] uppercase text-text-muted px-1">
            Seus registros de consentimento
          </p>
          <ConsentList records={consentRecords} />
        </div>

        {/* Rodapé legal */}
        <div className="bg-app-bg2 border border-border-strong rounded-card p-5 space-y-3">
          <p className="font-syne text-[10px] font-bold tracking-[0.14em] uppercase text-text-muted">
            Seus direitos (LGPD)
          </p>
          <p className="text-xs text-text-muted leading-relaxed">
            Você tem direito de acessar, corrigir, portar e eliminar seus dados pessoais,
            além de revogar consentimentos a qualquer tempo. Para exercer seus direitos,
            entre em contato com nosso DPO:
          </p>
          <a
            href={`mailto:${LEGAL_CONFIG.dpo.email}`}
            className="inline-flex items-center gap-1.5 text-xs font-syne font-semibold text-brand-primary hover:underline"
          >
            {LEGAL_CONFIG.dpo.email}
            <ExternalLink size={12} />
          </a>
          <div className="pt-1 border-t border-border-subtle">
            <Link
              href="/legal/privacidade"
              className="inline-flex items-center gap-1.5 text-xs text-text-muted hover:text-text-primary transition-colors"
            >
              Leia nossa Política de Privacidade completa
              <ExternalLink size={11} />
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
