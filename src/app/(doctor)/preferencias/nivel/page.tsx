import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { TrustTierBadge } from '@/components/trust/trust-tier-badge';
import { TierCriteriaChecklist } from '@/components/trust/tier-criteria-checklist';
import { TIER_LABEL, TIER_TAGLINE } from '@/lib/trust/criteria';
import type { Tier, TierSnapshot } from '@/lib/trust/types';

type ProfileRow = { id: string; role: string };

type DoctorTrustRow = {
  id: string;
  trust_tier: Tier | null;
  trust_tier_calculated_at: string | null;
  trust_score_snapshot: TierSnapshot | null;
};

type TierHistoryRow = {
  from_tier: string;
  to_tier: string;
  reason: string;
  changed_at: string;
};

export default async function TrustTierPage() {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) redirect('/login');

  const { data: rawProfile } = await sb
    .from('profiles')
    .select('id, role')
    .eq('user_id', user.id)
    .single();
  const profile = (rawProfile ?? null) as ProfileRow | null;
  if (profile?.role !== 'doctor' && profile?.role !== 'admin') {
    redirect('/dashboard');
  }

  // trust_* cols / doctor_trust_tier_history not in regen types yet
  const sbUntyped = sb as unknown as {
    from: (table: string) => {
      select: (cols: string) => {
        eq: (col: string, val: string) => {
          maybeSingle: () => Promise<{ data: unknown }>;
          order: (col: string, opts: { ascending: boolean }) => {
            limit: (n: number) => Promise<{ data: unknown }>;
          };
        };
      };
    };
  };

  const { data: rawDoctor } = await sbUntyped
    .from('doctors')
    .select('id, trust_tier, trust_tier_calculated_at, trust_score_snapshot')
    .eq('profile_id', profile.id)
    .maybeSingle();
  const doctor = (rawDoctor ?? null) as DoctorTrustRow | null;

  if (!doctor) {
    return (
      <div className="p-6">
        <p className="text-text-muted">Não foi possível carregar o nível.</p>
      </div>
    );
  }

  const tier = (doctor.trust_tier ?? 'unranked') as Tier;
  const snapshot = doctor.trust_score_snapshot;
  const calculatedAt = doctor.trust_tier_calculated_at
    ? new Date(doctor.trust_tier_calculated_at).toLocaleDateString('pt-BR')
    : null;

  // Histórico
  const { data: rawHistory } = await sbUntyped
    .from('doctor_trust_tier_history')
    .select('from_tier, to_tier, reason, changed_at')
    .eq('doctor_id', doctor.id)
    .order('changed_at', { ascending: false })
    .limit(10);

  const historyList = ((rawHistory ?? []) as TierHistoryRow[]);

  return (
    <main className="mx-auto max-w-3xl space-y-8 p-6">
      {/* Bloco 1 — Tier atual */}
      <section className="apex-card space-y-4 p-6">
        <h1 className="font-syne text-2xl font-bold">Seu nível</h1>
        <div className="flex items-center gap-4">
          <TrustTierBadge tier={tier} size="md" />
          <div className="space-y-0.5">
            <p className="text-base font-semibold">{TIER_LABEL[tier]}</p>
            <p className="text-xs text-text-muted">{TIER_TAGLINE[tier]}</p>
          </div>
        </div>
        {calculatedAt && (
          <p className="text-xs text-text-faint">
            Última avaliação: {calculatedAt} · Recálculo automático diário
          </p>
        )}
      </section>

      {/* Bloco 2 — Critérios */}
      <section className="apex-card p-6">
        {snapshot ? (
          <TierCriteriaChecklist snapshot={snapshot} currentTier={tier} />
        ) : (
          <p className="text-text-muted">
            Aguardando primeiro cálculo. Volte amanhã ou peça ao admin para forçar o recálculo.
          </p>
        )}
      </section>

      {/* Bloco 3 — Histórico */}
      {historyList.length > 0 && (
        <section className="apex-card p-6">
          <h2 className="font-syne text-lg font-semibold mb-3">Histórico</h2>
          <ul className="space-y-1.5 text-sm">
            {historyList.map((h, i) => (
              <li key={i} className="flex items-center gap-2 text-text-muted">
                <span className="text-text-faint w-20 text-xs">
                  {new Date(h.changed_at).toLocaleDateString('pt-BR')}
                </span>
                <span>
                  {h.from_tier === 'unranked' ? 'Início' : TIER_LABEL[h.from_tier as Tier]}
                  {' → '}
                  <strong className="text-text-primary">{TIER_LABEL[h.to_tier as Tier]}</strong>
                </span>
                <span className="text-xs text-text-faint">({h.reason})</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
