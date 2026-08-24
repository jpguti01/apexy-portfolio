import type { Metadata } from "next";
import { JsonLd } from "@/components/seo/json-ld";
import { SiteHeader } from "@/components/site/site-header";
import { SiteFooter } from "@/components/site/site-footer";
import {
  webPageSchema,
  breadcrumbsSchema,
  faqSchema,
  schemaGraph,
} from "@/lib/seo/json-ld";
import {
  Banknote,
  HeartHandshake,
  ClipboardList,
  LineChart,
  Sparkles,
  Bot,
  CheckCircle2,
  ArrowRight,
  Bell,
  ShieldCheck,
} from "lucide-react";
import { ApexyIconBadge } from "@/components/brand/apexy-icon-badge";

const TITLE = "Apex Assistente — Agentes IA pro seu consultório";
const DESCRIPTION =
  "4 agentes IA que cuidam de cobrança educada, reengajamento, rascunhos de plano e análise de adesão. Você revisa e aprova. Tudo no fluxo. R$ 199/mês.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/agentes" },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: "/agentes",
    type: "website",
  },
};

const AGENTS = [
  {
    icon: Banknote,
    name: "Cobrança Educada",
    tagline: "Diário · 10h",
    body:
      "Detecta pacientes com pagamento vencido há mais de 2 dias e gera rascunho de mensagem em tom amigável. Você revisa, aprova, e o Apex envia via WhatsApp com link PIX AbacatePay anexo automático.",
    bullets: [
      "Detecta overdue 2+ dias",
      "Gera link PIX automático no texto",
      "Você revisa antes de enviar",
    ],
  },
  {
    icon: HeartHandshake,
    name: "Reengajamento",
    tagline: "Semanal · Segunda 9h",
    body:
      "Identifica pacientes que sumiram há 14 dias ou mais e prepara rascunho gentil pra trazer de volta. Tom acolhedor, sem cobrança. Reduz churn silencioso sem você precisar lembrar de quem sumiu.",
    bullets: [
      "Inativos 14+ dias",
      "Mensagem PT-BR sem cobrança",
      "Você decide quem ativar",
    ],
  },
  {
    icon: ClipboardList,
    name: "Rascunho de Plano",
    tagline: "On-demand · Da sua ficha",
    body:
      "Botão na ficha do paciente. Apex Sonnet 4.6 gera plano alimentar com 4-5 refeições baseado em peso/altura/objetivo/restrições + Mifflin-St Jeor. PDF profissional vai automático no WhatsApp ao aprovar.",
    bullets: [
      "Mifflin-St Jeor calculado",
      "Itens BR reais",
      "PDF profissional automático",
    ],
  },
  {
    icon: LineChart,
    name: "Análise de Adesão",
    tagline: "Semanal · Segunda 8h",
    body:
      "Relatório semanal de quem está aderindo ao plano e quem não. Buckets (excelente/bom/baixo/ausente) + flag de pacientes em risco. Direcionamento pra próxima sessão sem você ter que abrir 30 perfis.",
    bullets: [
      "Buckets por check-ins",
      "Alerta pacientes em risco",
      "Insight pra próxima consulta",
    ],
  },
];

const STEPS = [
  {
    n: "01",
    icon: Bot,
    title: "Agentes rodam no fundo",
    body:
      "Cron 1× ao dia analisa seus pacientes e gera rascunhos quando faz sentido (vencimento, sumiço, padrão de adesão). Não dispara nada sem você revisar.",
  },
  {
    n: "02",
    icon: Bell,
    title: "Sino te avisa em tempo real",
    body:
      "Quando um rascunho chega, badge no topbar pulsa + toast com preview. Você abre Aprovações sabendo exatamente o que tem.",
  },
  {
    n: "03",
    icon: Sparkles,
    title: "Você revisa, edita, aprova",
    body:
      "Cada draft tem contexto do paciente + sugestão IA. Você troca palavras, ajusta tom, ou rejeita se não fizer sentido. Controle total.",
  },
  {
    n: "04",
    icon: CheckCircle2,
    title: "Apex envia automático",
    body:
      "Mensagem aprovada vai pro WhatsApp do paciente via Evolution API (Cloudfy self-host) + link PIX anexo (cobrança) ou PDF (plano). Você fica fora do envio manual.",
  },
];

const FAQ = [
  {
    question: "Quanto custa o Apex Assistente?",
    answer:
      "R$ 199/mês via PIX recorrente (AbacatePay). Inclui os 4 agentes premium, dashboard de uso, e suporte. Tem cancelamento a qualquer momento — sem fidelidade. Se ativar pra 1 paciente recuperar, já paga 3 meses.",
  },
  {
    question: "Posso testar antes de assinar?",
    answer:
      "Os agentes Free (Resumo da Manhã + Lembrete de Retorno) já vêm no plano Pro de graça. Premium tem janela de 7 dias gratis automática no primeiro mês — se não gostar, cancela sem pagar nada.",
  },
  {
    question: "Apex envia mensagem sem eu aprovar?",
    answer:
      "Nunca. Todo agente gera RASCUNHO pra você revisar. Você aprova, edita ou rejeita. Mensagem só sai depois do seu OK. Plus PDF de plano é renderizado server-side e anexado no WhatsApp — mas tudo passa pelo seu aprovo.",
  },
  {
    question: "E se o paciente não tem WhatsApp configurado?",
    answer:
      "Cobrança Educada e Reengajamento exigem telefone do paciente (vem no cadastro inicial). Rascunho de Plano funciona sem WhatsApp — você baixa o PDF e envia como preferir.",
  },
  {
    question: "Os textos parecem genéricos ou personalizados?",
    answer:
      "Personalizados. Apex consome contexto do paciente (nome, observações, último check-in, metas) + memória de longo prazo (alergias, preferências, histórico de respostas a planos anteriores). Sonnet 4.6 gera tom alinhado com seu estilo profissional. Você ainda pode editar antes de aprovar.",
  },
  {
    question: "Como funciona o limite de cobrança?",
    answer:
      "Sem limite por paciente. Mas o agente respeita TTL de 7 dias por rascunho: se não aprovar, vai pra arquivo morto. Plus dedup interno: não gera 2 rascunhos pro mesmo paciente no mesmo evento.",
  },
  {
    question: "Posso ter só 1 ou 2 dos 4 agentes?",
    answer:
      "Não. Os 4 estão integrados no mesmo Apex Assistente — desabilitar individual seria possível tecnicamente mas não faria sentido pro modelo: o sistema fica mais inteligente combinando os 4 sinais (cobrança identifica problema de retenção, reengajamento traz de volta, plano dá direção, adesão confirma).",
  },
  {
    question: "Onde ficam armazenados os rascunhos?",
    answer:
      "Supabase (PostgreSQL com RLS por doctor_id). Rascunhos aprovados ficam 90 dias no histórico pra você re-consultar. PDFs de plano ficam em Supabase Storage com signed URLs 7 dias. LGPD compliant.",
  },
];

export default function AgentesPage() {
  return (
    <div data-design="2.0" className="min-h-screen bg-app-bg text-text-primary font-body antialiased">
      <JsonLd
        data={schemaGraph([
          webPageSchema({ title: TITLE, description: DESCRIPTION, url: "/agentes" }),
          breadcrumbsSchema([
            { name: "Início", url: "/" },
            { name: "Apex Assistente", url: "/agentes" },
          ]),
          faqSchema(FAQ),
        ])}
      />

      <SiteHeader />

      <main>
        {/* Hero */}
        <section className="px-6 md:px-12 pt-32 pb-16 md:pb-24">
          <div className="max-w-5xl mx-auto text-center">
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] font-bold rounded-full px-2.5 py-1 bg-brand-primary-soft-15 text-brand-primary border border-brand-primary-soft-30 mb-6">
              <Sparkles className="size-3" /> Apex Assistente
            </span>
            <h1 className="font-syne text-4xl md:text-6xl lg:text-7xl font-extrabold tracking-tight leading-[1.05] mb-6">
              4 agentes IA cuidando do{" "}
              <span className="text-brand-primary">trabalho repetitivo.</span>
            </h1>
            <p className="text-lg md:text-xl text-[var(--color-muted)] max-w-2xl mx-auto leading-relaxed mb-10">
              Cobrança educada, reengajamento de pacientes inativos, rascunhos de plano alimentar e análise de adesão.
              Tudo gerado por Apex Sonnet 4.6 e aprovado por você antes de sair.
              R$ 199/mês.
            </p>
            <div className="flex flex-wrap gap-3 justify-center">
              <a
                href="/loja-agentes"
                className="inline-flex items-center px-7 py-3.5 rounded-full bg-brand-primary text-[var(--color-on-primary)] font-semibold text-base hover:opacity-90 transition"
              >
                Ativar Apex Assistente →
              </a>
              <a
                href="#como-funciona"
                className="inline-flex items-center px-6 py-3.5 text-[var(--color-muted)] hover:text-[var(--color-text)] transition"
              >
                Ver como funciona ↓
              </a>
            </div>
            <p className="mt-6 text-xs text-[var(--color-muted)] inline-flex items-center gap-1.5">
              <ShieldCheck className="size-3.5" />
              Você aprova antes de enviar · Cancelamento a qualquer momento · LGPD compliant
            </p>
          </div>
        </section>

        {/* Agents grid */}
        <section className="px-6 md:px-12 py-16 md:py-24 border-t border-[var(--color-border)]">
          <div className="max-w-6xl mx-auto">
            <h2 className="font-syne text-3xl md:text-4xl font-extrabold tracking-tight mb-3 text-center">
              Os 4 agentes
            </h2>
            <p className="text-center text-[var(--color-muted)] mb-12 max-w-2xl mx-auto">
              Cada um resolve um problema concreto que tira tempo do que importa: atender bem.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {AGENTS.map((agent) => {
                const Icon = agent.icon;
                return (
                  <article
                    key={agent.name}
                    className="p-7 rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg2)] hover:border-brand-primary-soft-30 transition-colors"
                  >
                    <div className="flex items-start gap-4 mb-4">
                      <ApexyIconBadge icon={Icon} tone="lime" size="lg" active />
                      <div className="min-w-0 flex-1">
                        <h3 className="font-syne text-xl font-bold mb-1">
                          {agent.name}
                        </h3>
                        <p className="text-xs font-mono uppercase tracking-wider text-[var(--color-muted)]">
                          {agent.tagline}
                        </p>
                      </div>
                    </div>
                    <p className="text-sm text-[var(--color-muted)] leading-relaxed mb-4">
                      {agent.body}
                    </p>
                    <ul className="space-y-1.5">
                      {agent.bullets.map((b) => (
                        <li key={b} className="flex items-start gap-2 text-xs">
                          <CheckCircle2 className="size-3.5 text-brand-primary mt-0.5 shrink-0" />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section
          id="como-funciona"
          className="px-6 md:px-12 py-16 md:py-24 border-t border-[var(--color-border)]"
        >
          <div className="max-w-5xl mx-auto">
            <h2 className="font-syne text-3xl md:text-4xl font-extrabold tracking-tight mb-3 text-center">
              Como funciona no dia a dia
            </h2>
            <p className="text-center text-[var(--color-muted)] mb-12">
              Sem automação cega. Você no loop, sempre.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {STEPS.map((step) => {
                const Icon = step.icon;
                return (
                  <div
                    key={step.n}
                    className="p-6 rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg2)]"
                  >
                    <div className="flex items-center gap-2 mb-3">
                      <span className="font-mono text-[10px] font-bold text-brand-primary tracking-widest">
                        {step.n}
                      </span>
                      <Icon className="size-4 text-brand-primary" />
                    </div>
                    <h3 className="font-syne text-base font-bold mb-2 leading-tight">
                      {step.title}
                    </h3>
                    <p className="text-xs text-[var(--color-muted)] leading-relaxed">
                      {step.body}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Pricing */}
        <section className="px-6 md:px-12 py-16 md:py-24 border-t border-[var(--color-border)]">
          <div className="max-w-3xl mx-auto">
            <h2 className="font-syne text-3xl md:text-4xl font-extrabold tracking-tight mb-12 text-center">
              Investimento
            </h2>
            <div className="relative p-8 md:p-10 rounded-3xl border-2 border-brand-primary bg-gradient-to-br from-brand-primary-soft-10 via-transparent to-transparent">
              <span className="absolute -top-3 left-1/2 -translate-x-1/2 inline-flex items-center gap-1 px-3 py-1 rounded-full bg-brand-primary text-[var(--color-on-primary)] text-[10px] font-bold uppercase tracking-widest">
                <Sparkles className="size-3" /> Apex Assistente
              </span>
              <div className="text-center mb-8">
                <p className="text-sm font-mono uppercase tracking-wider text-[var(--color-muted)] mb-2">
                  Plano único
                </p>
                <p className="font-syne text-6xl md:text-7xl font-extrabold tracking-tight">
                  R$ 199
                </p>
                <p className="text-sm text-[var(--color-muted)] mt-1">por mês via PIX</p>
              </div>
              <ul className="space-y-3 mb-8 max-w-md mx-auto">
                {[
                  "4 agentes premium ativos",
                  "Sino realtime quando rascunho chega",
                  "PDF profissional de plano automático",
                  "Link PIX AbacatePay automático em cobrança",
                  "Dashboard de uso e métricas",
                  "Cancelamento a qualquer momento",
                ].map((feat) => (
                  <li key={feat} className="flex items-center gap-3 text-sm">
                    <CheckCircle2 className="size-4 text-brand-primary shrink-0" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
              <a
                href="/loja-agentes"
                className="block w-full text-center px-7 py-4 rounded-full bg-brand-primary text-[var(--color-on-primary)] font-semibold text-base hover:opacity-90 transition"
              >
                Ativar Apex Assistente <ArrowRight className="inline size-4 ml-1" />
              </a>
              <p className="text-center text-xs text-[var(--color-muted)] mt-4">
                Plus os 2 agentes Free (Resumo Manhã + Lembrete Retorno) já vêm no plano Pro.
              </p>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="px-6 md:px-12 py-16 md:py-24 border-t border-[var(--color-border)]">
          <div className="max-w-3xl mx-auto">
            <h2 className="font-syne text-3xl md:text-4xl font-extrabold tracking-tight mb-12 text-center">
              Perguntas frequentes
            </h2>
            <div className="space-y-3">
              {FAQ.map((item) => (
                <details
                  key={item.question}
                  className="group rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg2)] overflow-hidden"
                >
                  <summary className="px-6 py-4 cursor-pointer font-semibold text-base flex items-start justify-between gap-4 hover:text-brand-primary transition-colors">
                    <span>{item.question}</span>
                    <span className="text-brand-primary text-xl mt-0.5 group-open:rotate-45 transition-transform">
                      +
                    </span>
                  </summary>
                  <div className="px-6 pb-5 -mt-1 text-sm text-[var(--color-muted)] leading-relaxed">
                    {item.answer}
                  </div>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="px-6 md:px-12 py-16 md:py-24 border-t border-[var(--color-border)]">
          <div className="max-w-3xl mx-auto text-center">
            <h2 className="font-syne text-3xl md:text-5xl font-extrabold tracking-tight mb-6 leading-tight">
              Pronto pra parar de mandar cobrança manualmente?
            </h2>
            <p className="text-lg text-[var(--color-muted)] mb-8">
              Em 5 minutos você ativa os 4 agentes e o Apex começa a trabalhar pra você na próxima cron 10h.
            </p>
            <a
              href="/loja-agentes"
              className="inline-flex items-center px-8 py-4 rounded-full bg-brand-primary text-[var(--color-on-primary)] font-semibold text-base hover:opacity-90 transition"
            >
              <Sparkles className="size-4 mr-2" />
              Ativar Apex Assistente
            </a>
            <p className="mt-4 text-xs text-[var(--color-muted)]">
              R$ 199/mês · PIX · Cancele a qualquer momento
            </p>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
