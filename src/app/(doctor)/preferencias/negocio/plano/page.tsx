import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { requirePortal } from '@/lib/auth/require';
import { effectiveTier } from '@/lib/tiers';
import { TierBadge } from '@/components/tiers/TierBadge';
import { SectionFrame } from '../../_components/section-frame';

export default async function Page() {
  const { profile } = await requirePortal('doctor');
  const supabase = await createClient();

  const { data: doctor } = await supabase
    .from('doctors')
    .select('subscription_tier, subscription_expires_at')
    .eq('profile_id', profile.id)
    .maybeSingle();

  const tier = profile.role === 'admin'
    ? 'master' as const
    : effectiveTier(
        (doctor?.subscription_tier as 'free' | 'pro' | 'master' | null) ?? null,
        doctor?.subscription_expires_at ?? null,
      );

  const tierLabel = tier === 'master' ? 'Master' : tier === 'pro' ? 'Pro' : 'Free';
  const expirationHint = doctor?.subscription_expires_at
    ? `Válido até ${new Date(doctor.subscription_expires_at).toLocaleDateString('pt-BR')}`
    : tier === 'free'
    ? 'Faça upgrade pra liberar features Pro'
    : 'Sem data de expiração';

  return (
    <SectionFrame title="Plano & cobrança" subtitle="Seu plano atual e gestão de assinatura">
      <div className="bg-surface border border-[var(--color-border)] rounded-card p-6 flex items-start gap-4">
        <TierBadge tier={tier} size="md" />
        <div className="flex-1 min-w-0">
          <p className="font-syne text-lg font-bold text-text-primary">Plano {tierLabel}</p>
          <p className="text-sm text-text-muted mt-0.5">{expirationHint}</p>
          {tier !== 'free' && (
            <p className="text-[12px] text-text-muted mt-2">
              Próxima cobrança calculada com base na data de renovação.
            </p>
          )}
        </div>
        <Link
          href="/preferencias/plano"
          className="btn-primary w-auto shrink-0 px-4 py-2 text-sm inline-flex items-center gap-1.5 whitespace-nowrap"
        >
          Gerenciar plano <ArrowRight size={14} />
        </Link>
      </div>

      <p className="text-[11px] text-text-faint">
        A página completa de gerenciamento de plano (upgrade, cancelamento, faturas) fica em{' '}
        <Link href="/preferencias/plano" className="underline">/preferencias/plano</Link>.
      </p>
    </SectionFrame>
  );
}
