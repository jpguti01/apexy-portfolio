import { redirect } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { requirePortal } from '@/lib/auth/require';
import { effectiveTier, type Tier } from '@/lib/tiers';
import { getAgentsForDoctor, hasAssistantSubscription } from '@/lib/agents/registry';
import { LojaAgentesClient } from '@/components/doctor/agents/loja-agentes-client';

export const dynamic = 'force-dynamic';

export default async function LojaAgentesPage() {
  const { profile } = await requirePortal('doctor');
  const supabase = await createClient();

  const { data: doctor } = await supabase
    .from('doctors')
    .select('id, specialty, subscription_tier, subscription_expires_at')
    .eq('profile_id', profile.id)
    .maybeSingle();

  if (!doctor) redirect('/dashboard');

  const specialty = doctor.specialty ?? 'nutricionista';
  const doctorTier: Tier = profile.role === 'admin'
    ? 'master'
    : effectiveTier(
        (doctor.subscription_tier as Tier | null) ?? null,
        doctor.subscription_expires_at ?? null,
      );

  const [agents, hasAssistant] = await Promise.all([
    getAgentsForDoctor(supabase, doctor.id, specialty),
    hasAssistantSubscription(supabase, doctor.id),
  ]);

  if (agents.length === 0) {
    return (
      <div data-design="2.0" className="mx-auto max-w-3xl px-5 pt-8 pb-24">
        <header className="mb-8 space-y-2">
          <h1 className="font-syne text-3xl font-extrabold text-text-primary">Central de Agentes</h1>
          <p className="text-sm text-text-muted">
            Agentes proativos para automatizar tarefas recorrentes da sua rotina.
          </p>
        </header>
        <div className="rounded-card border border-border-strong bg-app-bg2 p-8 text-center">
          <p className="text-sm text-text-muted">
            Não encontramos templates ativos para <span className="font-semibold text-text-primary">{specialty}</span>.
            Recarregue a página ou confira a configuração de templates no banco.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div data-design="2.0" className="mx-auto max-w-5xl px-5 pt-8 pb-24">
      <header className="mb-8 space-y-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="max-w-3xl space-y-3">
            <p className="font-syne text-xs font-bold uppercase tracking-[0.18em] text-brand-primary">
              Operação automatizada
            </p>
            <h1 className="font-syne text-3xl font-extrabold text-text-primary md:text-4xl">
              Central de Agentes
            </h1>
            <p className="text-sm leading-relaxed text-text-muted md:text-base">
              Agentes que visitam sua base, cruzam sinais N para N, criam rascunhos e notificam o especialista
              no momento certo. Free mostra oportunidades, Pro amplia análise e reengajamento, Master libera a
              operação completa com aprovações humanas antes de qualquer envio.
            </p>
          </div>

          <Link
            href="/preferencias/plano"
            className="inline-flex h-10 shrink-0 items-center justify-center rounded-input border border-border-strong px-4 font-syne text-xs font-bold text-text-primary transition-colors hover:border-brand-primary hover:text-brand-primary"
          >
            Ver planos
          </Link>
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          <div className="rounded-card border border-border-strong bg-app-bg2 p-4">
            <p className="font-syne text-[11px] font-bold uppercase tracking-[0.14em] text-text-muted">Como visita</p>
            <p className="mt-2 text-sm leading-relaxed text-text-primary">
              Lê agendas, pagamentos, retornos, check-ins e histórico para achar pacientes que pedem ação.
            </p>
          </div>
          <div className="rounded-card border border-border-strong bg-app-bg2 p-4">
            <p className="font-syne text-[11px] font-bold uppercase tracking-[0.14em] text-text-muted">Como decide</p>
            <p className="mt-2 text-sm leading-relaxed text-text-primary">
              Prioriza risco, urgência e potencial de retorno para transformar dados soltos em fila de trabalho.
            </p>
          </div>
          <div className="rounded-card border border-border-strong bg-app-bg2 p-4">
            <p className="font-syne text-[11px] font-bold uppercase tracking-[0.14em] text-text-muted">Como opera</p>
            <p className="mt-2 text-sm leading-relaxed text-text-primary">
              Notifica, gera rascunhos e registra execuções. Mensagens e planos passam por aprovação.
            </p>
          </div>
        </div>
      </header>

      {doctorTier !== 'master' && !hasAssistant && (
        <div className="mb-6 flex items-start justify-between gap-4 rounded-card border border-brand-primary/30 bg-brand-primary/5 p-5">
          <div className="space-y-1">
            <p className="font-syne text-sm font-bold text-brand-primary">
              Mais agentes disponíveis no próximo plano
            </p>
            <p className="text-xs leading-relaxed text-text-muted">
              Pro libera análise e reengajamento. Master libera cobrança, rascunho de plano e operação completa.
            </p>
          </div>
          <Link
            href="/preferencias/plano"
            className="shrink-0 font-syne text-xs font-bold text-brand-primary hover:underline"
          >
            Ver planos
          </Link>
        </div>
      )}

      <LojaAgentesClient
        agents={agents}
        hasAssistant={hasAssistant}
        doctorTier={doctorTier}
      />
    </div>
  );
}
