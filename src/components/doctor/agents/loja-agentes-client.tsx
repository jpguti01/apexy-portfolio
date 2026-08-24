'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  BarChart3,
  Bell,
  CheckCircle2,
  Clock3,
  FileText,
  Lightbulb,
  Lock,
  MessageSquare,
  Network,
  Radio,
  ShieldCheck,
  Sparkles,
  Target,
  Workflow,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import type { AgentForDoctor, AgentCategory, ScheduleConfig } from '@/lib/agents/registry';

const CATEGORY_ICON: Record<AgentCategory, LucideIcon> = {
  insight: Lightbulb,
  engagement: MessageSquare,
  plan: FileText,
  reminder: Bell,
  analytics: BarChart3,
};

const CATEGORY_LABEL: Record<AgentCategory, string> = {
  insight: 'Insight',
  engagement: 'Engajamento',
  plan: 'Plano',
  reminder: 'Lembrete',
  analytics: 'Análise',
};

const DAYS_LABEL = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

type OperationCopy = {
  observes: string;
  prepares: string;
  notifies: string;
  outcome: string;
  impact: string;
};

const AGENT_OPERATION_COPY: Record<string, OperationCopy> = {
  resumo_manha: {
    observes: 'Agenda do dia, check-ins, pendências e pacientes sem atualização.',
    prepares: 'Briefing matinal com prioridades, riscos e próximos contatos.',
    notifies: 'Resumo no painel antes do primeiro atendimento.',
    outcome: 'Começar o dia sabendo quem precisa de atenção.',
    impact: 'Menos surpresa operacional no início da manhã.',
  },
  lembrete_retorno: {
    observes: 'Retornos vencidos ou próximos, janela de 7 dias e histórico recente.',
    prepares: 'Lista priorizada de pacientes que podem escapar do acompanhamento.',
    notifies: 'Aviso recorrente para recuperar continuidade.',
    outcome: 'Aumentar retorno sem depender de conferência manual.',
    impact: 'Mais pacientes voltando no tempo certo.',
  },
  cobranca_educada: {
    observes: 'Pagamentos vencidos, tom do relacionamento e status do paciente.',
    prepares: 'Rascunho de cobrança com linguagem profissional e humana.',
    notifies: 'Pedido de aprovação antes de qualquer mensagem.',
    outcome: 'Recuperar receita sem desgastar o vínculo.',
    impact: 'Cobrança com cadência, registro e controle.',
  },
  reengajamento: {
    observes: 'Pacientes sem check-in, sem retorno ou sem sinal de progresso.',
    prepares: 'Mensagem de retomada com contexto e tom acolhedor.',
    notifies: 'Rascunho em aprovações quando há chance real de retorno.',
    outcome: 'Trazer pessoas de volta antes de virarem churn.',
    impact: 'Carteira mais viva e menos abandono silencioso.',
  },
  rascunho_plano: {
    observes: 'Histórico, objetivo, evolução, preferências e últimas anotações.',
    prepares: 'Primeira versão do plano para revisão do especialista.',
    notifies: 'Rascunho disponível na ficha antes do envio.',
    outcome: 'Ganhar velocidade mantendo decisão clínica na mão do profissional.',
    impact: 'Menos tempo repetindo estrutura de plano.',
  },
  analise_adesao: {
    observes: 'Check-ins, presença, execução do plano, atrasos e queda de consistência.',
    prepares: 'Relatório semanal com riscos, padrões e próximos passos.',
    notifies: 'Resumo acionável para orientar a semana.',
    outcome: 'Saber quem precisa de intervenção antes de perder tração.',
    impact: 'Acompanhamento mais preventivo e menos reativo.',
  },
  radar_oportunidade: {
    observes: 'Planos vencendo, adesao recente, retornos, pacote ativo e sinais de upgrade.',
    prepares: 'Ranking de oportunidades por paciente, motivo, score e proximo passo sugerido.',
    notifies: 'Relatorio em aprovacoes para o especialista decidir quem abordar primeiro.',
    outcome: 'Transformar sinais dispersos em fila comercial e clinica priorizada.',
    impact: 'Mais retornos, upgrades e pacotes sem perseguir planilhas.',
  },
  campanhas_inteligentes: {
    observes: 'Segmentos ativos, mornos, inativos, planos vencendo e prova social disponivel.',
    prepares: 'Sugestoes de campanhas por objetivo, publico, copy e acao seguinte.',
    notifies: 'Rascunho agrupado em aprovacoes, sem disparo automatico.',
    outcome: 'Criar comunicacao N para N sem montar lista manualmente.',
    impact: 'Carteira mais aquecida com mensagens no momento certo.',
  },
  copiloto_aprovacoes: {
    observes: 'Fila de aprovacoes, idade dos rascunhos, expiracao e itens sensiveis.',
    prepares: 'Agrupamento por risco, tipo de agente e recomendacao de ordem de revisao.',
    notifies: 'Relatorio de priorizacao quando ha fila pendente.',
    outcome: 'Acelerar a revisao sem abrir mao de controle humano.',
    impact: 'Menos acumulacao de rascunhos e menos perda por prazo.',
  },
};

const FALLBACK_OPERATION_COPY: Record<AgentCategory, OperationCopy> = {
  insight: {
    observes: 'Sinais importantes da carteira e mudanças recentes.',
    prepares: 'Resumo objetivo para apoiar decisões rápidas.',
    notifies: 'Insight no painel quando houver prioridade.',
    outcome: 'Enxergar oportunidades sem procurar manualmente.',
    impact: 'Mais clareza para decidir o próximo passo.',
  },
  engagement: {
    observes: 'Comportamento, ausência de contato e chance de retorno.',
    prepares: 'Rascunhos e sugestões de abordagem.',
    notifies: 'Pedido de aprovação quando a ação estiver pronta.',
    outcome: 'Manter pacientes em movimento.',
    impact: 'Menos abandono e mais continuidade.',
  },
  plan: {
    observes: 'Dados do paciente, evolução e contexto do atendimento.',
    prepares: 'Rascunhos estruturados para revisão.',
    notifies: 'Material pronto para ajuste do especialista.',
    outcome: 'Produzir com mais velocidade sem perder controle.',
    impact: 'Mais consistência na entrega.',
  },
  reminder: {
    observes: 'Datas, retornos e eventos que pedem contato.',
    prepares: 'Lista do que precisa acontecer agora.',
    notifies: 'Lembrete recorrente no painel.',
    outcome: 'Reduzir esquecimentos operacionais.',
    impact: 'Rotina mais previsível.',
  },
  analytics: {
    observes: 'Tendências, frequência e adesão da carteira.',
    prepares: 'Relatórios com leitura prática.',
    notifies: 'Resumo periódico com prioridades.',
    outcome: 'Antecipar problemas antes que virem perda.',
    impact: 'Gestão mais profissional da carteira.',
  },
};

const WORKFLOW_STEPS: Array<{ title: string; description: string; icon: LucideIcon }> = [
  {
    title: 'Escuta sinais',
    description: 'Agenda, pagamentos, check-ins, retornos e histórico.',
    icon: Radio,
  },
  {
    title: 'Cruza N para N',
    description: 'Liga paciente, contexto, risco, canal e melhor próximo passo.',
    icon: Network,
  },
  {
    title: 'Prepara ação',
    description: 'Gera resumo, rascunho, relatório ou fila de prioridade.',
    icon: Workflow,
  },
  {
    title: 'Pede aprovação',
    description: 'Tudo sensível passa pelo especialista antes de sair.',
    icon: ShieldCheck,
  },
];

function formatSchedule(s: ScheduleConfig): string {
  if (s.type === 'on_demand') return 'Sob demanda';
  const days = s.days.map((d) => DAYS_LABEL[d]).join(', ');
  if (s.type === 'daily') return `${days} às ${s.time}`;
  return `Toda ${days} às ${s.time}`;
}

function formatLastRun(value: string): string {
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value));
}

function tierLabel(tier: string): string {
  const normalized = tier.toLowerCase();
  if (normalized === 'master') return 'Master';
  if (normalized === 'pro') return 'Pro';
  return 'Free';
}

function OperationLine({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: string;
  icon: LucideIcon;
}) {
  return (
    <div className="grid grid-cols-[18px_76px_1fr] gap-2 text-xs leading-relaxed">
      <Icon size={14} className="mt-0.5 text-brand-primary" />
      <span className="font-syne font-bold uppercase tracking-[0.1em] text-text-muted">{label}</span>
      <span className="text-text-primary">{value}</span>
    </div>
  );
}

interface Props {
  agents: AgentForDoctor[];
  hasAssistant: boolean;
  doctorTier: string;
}

export function LojaAgentesClient({ agents, hasAssistant, doctorTier }: Props) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [pendingKind, setPendingKind] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const availableCount = agents.filter((agent) => agent.available).length;
  const freeCount = agents.filter((agent) => agent.requiredTier === 'free').length;
  const proCount = agents.filter((agent) => agent.requiredTier === 'pro').length;
  const masterCount = agents.filter((agent) => agent.requiredTier === 'master').length;
  const lockedCount = agents.length - availableCount;
  const currentTierLabel = tierLabel(doctorTier);

  const handleToggle = async (kind: string, currentEnabled: boolean, available: boolean) => {
    if (!available && !currentEnabled) {
      router.push('/preferencias/plano');
      return;
    }

    setError(null);
    setPendingKind(kind);
    try {
      const res = await fetch('/api/agents/toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ template_kind: kind, enabled: !currentEnabled }),
      });

      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        if (json.error === 'subscription_required') {
          router.push('/preferencias/plano');
        } else {
          setError('Não foi possível atualizar o agente. Tente novamente.');
        }
        return;
      }

      startTransition(() => router.refresh());
    } catch {
      setError('Erro de conexão. Tente novamente.');
    } finally {
      setPendingKind(null);
    }
  };

  return (
    <div className="space-y-6">
      {error && (
        <div className="rounded-card border border-brand-red/30 bg-brand-red/10 p-3 text-sm text-brand-red">
          {error}
        </div>
      )}

      <section className="grid gap-3 md:grid-cols-4">
        <div className="rounded-card border border-border-strong bg-app-bg2 p-4">
          <p className="font-syne text-[11px] font-bold uppercase tracking-[0.14em] text-text-muted">Plano atual</p>
          <p className="mt-2 font-syne text-xl font-extrabold text-text-primary">{currentTierLabel}</p>
          <p className="mt-1 text-xs text-text-muted">
            {hasAssistant ? 'Add-on Assistente ativo.' : `${availableCount} agentes liberados.`}
          </p>
        </div>
        <div className="rounded-card border border-border-strong bg-app-bg2 p-4">
          <p className="font-syne text-[11px] font-bold uppercase tracking-[0.14em] text-text-muted">Agentes livres</p>
          <p className="mt-2 font-syne text-xl font-extrabold text-text-primary">{freeCount}</p>
          <p className="mt-1 text-xs text-text-muted">Insights e lembretes operacionais.</p>
        </div>
        <div className="rounded-card border border-border-strong bg-app-bg2 p-4">
          <p className="font-syne text-[11px] font-bold uppercase tracking-[0.14em] text-text-muted">Pro</p>
          <p className="mt-2 font-syne text-xl font-extrabold text-text-primary">{proCount}</p>
          <p className="mt-1 text-xs text-text-muted">Análise e reengajamento.</p>
        </div>
        <div className="rounded-card border border-border-strong bg-app-bg2 p-4">
          <p className="font-syne text-[11px] font-bold uppercase tracking-[0.14em] text-text-muted">Master</p>
          <p className="mt-2 font-syne text-xl font-extrabold text-text-primary">
            {masterCount}
          </p>
          <p className="mt-1 text-xs text-text-muted">Cobrança, planos e operação total.</p>
        </div>
      </section>

      <section className="rounded-card border border-border-strong bg-app-bg2 p-5">
        <div className="mb-5 flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="font-syne text-sm font-bold text-text-primary">Operação N para N</p>
            <p className="mt-1 max-w-2xl text-xs leading-relaxed text-text-muted">
              A proposta é tirar a rotina do modo lista e levar para uma esteira: detectar, decidir, preparar,
              aprovar e registrar.
            </p>
          </div>
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-brand-primary/30 bg-brand-primary/10 px-3 py-1 font-syne text-[10px] font-bold uppercase tracking-[0.12em] text-brand-primary">
            <Zap size={11} />
            Automação supervisionada
          </span>
        </div>

        <div className="grid gap-3 md:grid-cols-4">
          {WORKFLOW_STEPS.map(({ title, description, icon: Icon }, index) => (
            <div key={title} className="relative rounded-card border border-border-subtle bg-app-bg3/40 p-4">
              {index < WORKFLOW_STEPS.length - 1 && (
                <ArrowRight
                  size={16}
                  className="absolute -right-2 top-1/2 hidden -translate-y-1/2 text-text-muted md:block"
                />
              )}
              <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-card bg-brand-primary/10 text-brand-primary">
                <Icon size={17} />
              </div>
              <p className="font-syne text-sm font-bold text-text-primary">{title}</p>
              <p className="mt-1 text-xs leading-relaxed text-text-muted">{description}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="grid gap-3 md:grid-cols-3">
        <div className="rounded-card border border-border-strong bg-app-bg2 p-5">
          <div className="mb-3 flex items-center gap-2 text-brand-primary">
            <Lightbulb size={16} />
            <p className="font-syne text-sm font-bold text-text-primary">Free</p>
          </div>
          <p className="text-xs leading-relaxed text-text-muted">
            Ideal para enxergar sinais: resumos, lembretes e oportunidades que antes dependiam de conferência manual.
          </p>
        </div>
        <div className="rounded-card border border-border-strong bg-app-bg2 p-5">
          <div className="mb-3 flex items-center gap-2 text-brand-primary">
            <Target size={16} />
            <p className="font-syne text-sm font-bold text-text-primary">Pro</p>
          </div>
          <p className="text-xs leading-relaxed text-text-muted">
            Libera análise de adesão e reengajamento para acompanhar a carteira com mais contexto.
          </p>
        </div>
        <div className="rounded-card border border-brand-primary/35 bg-brand-primary/5 p-5">
          <div className="mb-3 flex items-center gap-2 text-brand-primary">
            <Sparkles size={16} />
            <p className="font-syne text-sm font-bold text-text-primary">Master</p>
          </div>
          <p className="text-xs leading-relaxed text-text-muted">
            Libera a operação completa: cobranças, rascunhos de plano, análise, reengajamento e aprovações.
          </p>
        </div>
      </section>

      {lockedCount > 0 && (
        <button
          type="button"
          onClick={() => router.push('/preferencias/plano')}
          className="w-full rounded-card border p-5 text-left transition-colors hover:bg-brand-primary/[0.04]"
          style={{
            borderColor: 'rgb(168 85 247 / 0.3)',
            background: 'linear-gradient(135deg, rgb(168 85 247 / 0.08), rgb(212 245 106 / 0.04))',
          }}
        >
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="flex items-start gap-3">
              <div
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
                style={{ background: 'linear-gradient(135deg, var(--color-primary, #d4f56a), rgb(168 85 247))' }}
              >
                <Sparkles size={18} className="text-on-primary" />
              </div>
              <div>
                <p className="mb-1 text-sm font-semibold text-text-primary">
                  Desbloqueie operação completa por R$ 199/mês
                </p>
                <p className="max-w-2xl text-[12px] leading-relaxed text-text-muted">
                  Suba para Pro para análise e reengajamento, ou Master para liberar todos os agentes com aprovações,
                  notificações e histórico de execução.
                </p>
              </div>
            </div>
            <span className="inline-flex w-fit items-center gap-1.5 whitespace-nowrap font-syne text-[11px] font-bold text-brand-primary">
              Ver planos
              <ArrowRight size={12} />
            </span>
          </div>
        </button>
      )}

      <section className="space-y-3">
        <div className="flex flex-col gap-1 md:flex-row md:items-end md:justify-between">
          <div>
            <h2 className="font-syne text-xl font-extrabold text-text-primary">Agentes disponíveis</h2>
            <p className="mt-1 text-sm text-text-muted">
              Cada card mostra o gatilho operacional, o que o agente prepara e o ganho esperado.
            </p>
          </div>
          <span className="text-xs text-text-muted">
            {availableCount} de {agents.length} liberados nesta conta
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {agents.map(({ template, state, available, requiredTier }) => {
            const Icon = CATEGORY_ICON[template.category];
            const operation = AGENT_OPERATION_COPY[template.kind] ?? FALLBACK_OPERATION_COPY[template.category];
            const enabled = state?.enabled === true;
            const isPending = pendingKind === template.kind;
            const locked = !available;
            const requiredTierLabel = tierLabel(requiredTier);
            const statusText = enabled ? 'Ativo' : locked ? `Requer ${requiredTierLabel}` : 'Pronto';

            return (
              <article
                key={template.kind}
                className={`rounded-card border p-5 transition-all ${
                  enabled
                    ? 'border-brand-primary/40 bg-brand-primary/5'
                    : locked
                      ? 'border-border-strong bg-app-bg2 opacity-95'
                      : 'border-border-strong bg-app-bg2'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-card ${
                        enabled ? 'bg-brand-primary/15 text-brand-primary' : 'bg-app-bg3 text-text-muted'
                      }`}
                    >
                      <Icon size={18} />
                    </div>
                    <div className="min-w-0">
                      <p className="font-syne text-base font-bold leading-tight text-text-primary">{template.name}</p>
                      <p className="mt-1 font-syne text-[10px] font-bold uppercase tracking-[0.12em] text-text-muted">
                        {CATEGORY_LABEL[template.category]}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-col items-end gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-syne text-[10px] font-bold tracking-wide ${
                        requiredTier !== 'free'
                          ? 'border-brand-primary/20 bg-brand-primary/10 text-brand-primary'
                          : 'border-border-strong bg-app-bg3 text-text-muted'
                      }`}
                    >
                      {requiredTier !== 'free' ? <Sparkles size={10} /> : <CheckCircle2 size={10} />}
                      {requiredTierLabel}
                    </span>
                    <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-text-muted">
                      {statusText}
                    </span>
                  </div>
                </div>

                <p className="mt-4 text-sm leading-relaxed text-text-muted">{template.description}</p>

                <div className="mt-4 space-y-2 border-y border-border-subtle py-4">
                  <OperationLine label="Detecta" value={operation.observes} icon={Radio} />
                  <OperationLine label="Prepara" value={operation.prepares} icon={Workflow} />
                  <OperationLine label="Notifica" value={operation.notifies} icon={Bell} />
                  <OperationLine label="Ajuda" value={operation.outcome} icon={Target} />
                </div>

                <div className="mt-4 rounded-card border border-border-subtle bg-app-bg3/40 p-3">
                  <p className="font-syne text-[10px] font-bold uppercase tracking-[0.12em] text-text-muted">
                    Ganho esperado
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-text-primary">{operation.impact}</p>
                </div>

                <div className="mt-4 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-xs text-text-muted">
                      <Clock3 size={13} />
                      <span>{formatSchedule(template.defaultSchedule)}</span>
                    </div>
                    {state?.lastRunAt && (
                      <p className="mt-1 font-mono text-[10px] text-text-muted">
                        Última execução: {formatLastRun(state.lastRunAt)}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleToggle(template.kind, enabled, available)}
                    disabled={isPending}
                    aria-pressed={enabled}
                    aria-label={enabled ? `Desligar ${template.name}` : `Ativar ${template.name}`}
                    className={`relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:cursor-wait disabled:opacity-50 ${
                      enabled ? 'bg-brand-primary' : 'border border-border-strong bg-app-bg3'
                    }`}
                  >
                    <span
                      className={`absolute top-1 block h-4 w-4 rounded-full bg-white transition-transform ${
                        enabled ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>

                {locked && !available && (
                  <button
                    type="button"
                    onClick={() => router.push('/preferencias/plano')}
                    className="mt-4 flex w-full items-center justify-between gap-3 rounded-card border border-border-subtle bg-app-bg3/40 px-3 py-2 text-left transition-colors hover:border-brand-primary/40"
                  >
                    <span className="flex items-center gap-2 text-xs text-text-muted">
                      <Lock size={12} />
                      Requer plano {requiredTierLabel}
                    </span>
                    <ArrowRight size={13} className="text-brand-primary" />
                  </button>
                )}
              </article>
            );
          })}
        </div>
      </section>

      <section className="rounded-card border border-border-strong bg-app-bg2 p-5">
        <div className="mb-4 flex items-center gap-2 text-brand-primary">
          <ShieldCheck size={16} />
          <p className="font-syne text-sm font-bold text-text-primary">Garantia da esteira</p>
        </div>
        <div className="grid gap-3 md:grid-cols-3">
          <div className="border-l border-brand-primary/40 pl-3">
            <p className="font-syne text-sm font-bold text-text-primary">Cron com agenda real</p>
            <p className="mt-1 text-xs leading-relaxed text-text-muted">
              Agentes agendados recebem proximo ciclo ao ativar. Agentes sob demanda ficam fora do cron.
            </p>
          </div>
          <div className="border-l border-brand-primary/40 pl-3">
            <p className="font-syne text-sm font-bold text-text-primary">Aprovacao humana</p>
            <p className="mt-1 text-xs leading-relaxed text-text-muted">
              Cobrancas, campanhas, planos e reengajamentos entram em aprovacoes antes de qualquer envio.
            </p>
          </div>
          <div className="border-l border-brand-primary/40 pl-3">
            <p className="font-syne text-sm font-bold text-text-primary">Sem duplicidade</p>
            <p className="mt-1 text-xs leading-relaxed text-text-muted">
              Relatorios e mensagens conferem pendencias abertas para evitar repetir a mesma acao.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
