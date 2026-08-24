import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/seo/json-ld";
import { SiteHeader } from "@/components/site/site-header";
import { SiteFooter } from "@/components/site/site-footer";
import {
  webPageSchema,
  breadcrumbsSchema,
  faqSchema,
  schemaGraph,
} from "@/lib/seo/json-ld";
import { DoctorLeadForm } from "./DoctorLeadForm";

const TITLE = "Para profissionais — Apexy Performance";
const DESCRIPTION =
  "Sistema operacional pra nutricionistas, personal trainers e médicos. Agenda, prontuário, cobrança PIX, IA copiloto e marketplace integrados.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/para-profissionais" },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: "/para-profissionais",
    type: "website",
  },
};

const FAQ = [
  {
    question: "Quanto custa pra entrar na Apexy como profissional?",
    answer:
      "Cadastro é grátis. Você usa o plano Free (com tabela TACO e features básicas) sem custo. Quando quiser desbloquear marcas brasileiras de alimentos, IA avançada e ferramentas Pro, paga R$ 79/mês. Plano Master (R$ 199/mês) tem comissão reduzida no marketplace + tudo integrado.",
  },
  {
    question: "Quanto a Apexy cobra de comissão por consulta?",
    answer:
      "Free e Pro: 30%. Master: 15%. Comissão é descontada automaticamente do pagamento recebido dentro da Apexy. Sua parte fica no saldo interno e é repassada por PIX no ciclo automático configurado.",
  },
  {
    question: "Preciso ter CRN/CREF/CRM ativo?",
    answer:
      "Sim. Verificamos seu registro no conselho regional antes de te listar publicamente no marketplace. Profissional sem registro ativo só pode usar o app como ferramenta interna (sem aparecer pra paciente).",
  },
  {
    question: "Como funciona o agendamento?",
    answer:
      "Você define disponibilidade na agenda Apexy (slots de 30/45/60 min). Paciente escolhe, paga via PIX, e a consulta é confirmada automaticamente. Você recebe lembrete por WhatsApp. A consulta acontece por vídeo dentro do próprio app ou pela ferramenta que preferir (Google Meet/Zoom).",
  },
  {
    question: "O que vem incluído desde o cadastro?",
    answer:
      "Agenda integrada com pagamento PIX, prontuário eletrônico, plano alimentar/treino direto no app do paciente, registro de refeições por voz pelo paciente (Apex Voice), 377 exercícios catalogados em 3D, check-in diário do paciente, IA copiloto (Apex) pra te ajudar em anamnese e follow-up, e listagem no marketplace público.",
  },
  {
    question: "Posso migrar meus pacientes atuais pra Apexy?",
    answer:
      "Sim. Importação via CSV (nome, email, telefone, observações). Cada paciente vira uma 'shadow account' até reivindicar via convite enviado por WhatsApp. Migração não interrompe atendimento — você atende paralelamente até todos transitarem.",
  },
  {
    question: "Como meus pacientes encontram meu perfil?",
    answer:
      "Você ganha página própria em apexy.app/nutricionistas/seu-nome, otimizada pra SEO. Aparece no marketplace por filtros (especialidade, cidade, preço, modalidade). Quando pacientes pesquisam 'nutricionista online' no Google, seu perfil compete com os outros profissionais Apexy. Quanto mais reviews verificadas, mais visibilidade.",
  },
  {
    question: "E se eu quiser cancelar?",
    answer:
      "Cancelamento a qualquer momento via dashboard. Seus dados, pacientes e prontuários são exportáveis em PDF/CSV — você leva tudo embora. Sem cláusula de fidelidade.",
  },
];

const BENEFITS = [
  {
    title: "Tempo de volta no seu dia",
    body: "Cobrança automática via PIX, lembretes pra paciente, reagendamento self-service, prontuário com IA. O que tomava 1h por paciente vira 10 min.",
  },
  {
    title: "Marketplace inverso — pacientes te encontram",
    body: "Sua página otimizada pra SEO + filtros que pacientes usam (especialidade, cidade, modalidade). Você não persegue clientes. Eles vêm.",
  },
  {
    title: "Cobrança PIX integrada",
    body: "Cliente paga no agendamento — você só atende quem confirmou. Sem inadimplência. Apexy separa a comissão direto e agenda o repasse automático da sua parte.",
  },
  {
    title: "Apex IA — copiloto que pensa com você",
    body: "Antes da consulta: pré-análise do prontuário. Durante: sugestões em tempo real. Depois: follow-up automático e geração de conteúdo. Você atende, IA cuida do resto.",
  },
  {
    title: "Treino guiado em 3D + plano alimentar individualizado",
    body: "Pacientes recebem seu plano no app — não em PDF que esquecem. 377 exercícios com modelo 3D, 10k alimentos brasileiros, check-in diário automatizado.",
  },
  {
    title: "Marketing automático",
    body: "Lembrete pré-consulta, recap semanal de evolução, follow-up de paciente inativo, reengajamento. Tudo automatizado. Você só atende.",
  },
];

const STEPS = [
  {
    n: "01",
    title: "Inscreve em 5 min",
    body: "Preenche o formulário abaixo. Recebemos seu interesse e validamos seu registro no conselho.",
  },
  {
    n: "02",
    title: "Equipe Apexy te liga",
    body: "Em até 2 dias úteis, falamos com você por WhatsApp pra entender seu contexto, responder dúvidas e mostrar a plataforma rodando.",
  },
  {
    n: "03",
    title: "Onboarding em 1 dia",
    body: "Setup do perfil, importação de pacientes (opcional), configuração da agenda e cobrança PIX. Você sai com tudo pronto.",
  },
  {
    n: "04",
    title: "Começa a atender",
    body: "Marketplace público + suas consultas com cobrança automática. Sem letra miúda, sem cláusula de fidelidade.",
  },
];

export default function ParaProfissionaisPage() {
  return (
    <div data-design="2.0" className="min-h-screen bg-app-bg text-text-primary font-body antialiased">
      <JsonLd
        data={schemaGraph([
          webPageSchema({
            title: TITLE,
            description: DESCRIPTION,
            url: "/para-profissionais",
          }),
          breadcrumbsSchema([
            { name: "Início", url: "/" },
            { name: "Para profissionais", url: "/para-profissionais" },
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
              Para profissionais
            </span>
            <h1 className="font-syne text-4xl md:text-6xl lg:text-7xl font-extrabold tracking-tight leading-[1.05] mb-6">
              Atenda mais.{" "}
              <span className="text-brand-primary">Trabalhe menos.</span>
            </h1>
            <p className="text-lg md:text-xl text-[var(--color-muted)] max-w-2xl mx-auto leading-relaxed mb-10">
              Apexy é o sistema operacional pra nutricionistas, personal trainers e médicos que querem parar de gastar 50% do tempo com tarefas administrativas. Agenda + cobrança PIX + prontuário + marketplace + IA copiloto — integrados.
            </p>
            <div className="flex flex-wrap gap-3 justify-center">
              <a
                href="#inscrever"
                className="inline-flex items-center px-7 py-3.5 rounded-full bg-brand-primary text-[var(--color-on-primary)] font-semibold text-base hover:opacity-90 transition"
              >
                Quero entrar na Apexy →
              </a>
              <a
                href="#como-funciona"
                className="inline-flex items-center px-6 py-3.5 text-[var(--color-muted)] hover:text-[var(--color-text)] transition"
              >
                Ver como funciona ↓
              </a>
            </div>
            <p className="mt-6 text-xs text-[var(--color-muted)]">
              Verificação CRN/CREF/CRM obrigatória · Cadastro grátis · Sem fidelidade
            </p>
          </div>
        </section>

        {/* Benefits */}
        <section className="px-6 md:px-12 py-16 md:py-24 border-t border-[var(--color-border)]">
          <div className="max-w-5xl mx-auto">
            <h2 className="font-syne text-3xl md:text-4xl font-extrabold tracking-tight mb-12 text-center">
              O que você ganha
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {BENEFITS.map((b) => (
                <div
                  key={b.title}
                  className="p-7 rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg2)] hover:border-brand-primary-soft-30 transition-colors"
                >
                  <h3 className="font-syne text-lg font-bold mb-3 leading-tight">
                    {b.title}
                  </h3>
                  <p className="text-sm text-[var(--color-muted)] leading-relaxed">
                    {b.body}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Como funciona */}
        <section id="como-funciona" className="px-6 md:px-12 py-16 md:py-24 border-t border-[var(--color-border)]">
          <div className="max-w-5xl mx-auto">
            <h2 className="font-syne text-3xl md:text-4xl font-extrabold tracking-tight mb-12 text-center">
              Como funciona
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {STEPS.map((s) => (
                <div key={s.n} className="relative pl-14">
                  <span className="absolute left-0 top-0 size-11 rounded-full bg-brand-primary text-[var(--color-on-primary)] font-syne text-lg font-extrabold inline-flex items-center justify-center">
                    {s.n}
                  </span>
                  <h3 className="font-syne text-lg font-bold mb-2 leading-tight">
                    {s.title}
                  </h3>
                  <p className="text-sm text-[var(--color-muted)] leading-relaxed">
                    {s.body}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Pricing snapshot */}
        <section className="px-6 md:px-12 py-16 md:py-24 border-t border-[var(--color-border)]">
          <div className="max-w-5xl mx-auto">
            <h2 className="font-syne text-3xl md:text-4xl font-extrabold tracking-tight mb-3 text-center">
              Planos transparentes
            </h2>
            <p className="text-center text-[var(--color-muted)] mb-12">
              Sem letra miúda. Sem cláusula de fidelidade. Cancelamento a qualquer momento.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <PlanCard
                name="Free"
                price="R$ 0"
                period="pra sempre"
                description="Comece sem custo. TACO completo, agenda, cobrança PIX, IA básica."
                features={["Tabela TACO oficial", "Agenda + cobrança PIX", "10 pacientes ativos", "Marketplace público"]}
                commission="30%"
              />
              <PlanCard
                name="Pro"
                price="R$ 79"
                period="por mês"
                highlight
                description="Pra quem já atende profissionalmente. Marcas brasileiras + IA avançada."
                features={["TACO + 10k alimentos BR", "Pacientes ilimitados", "Apex IA copiloto", "Conteúdo automatizado"]}
                commission="30%"
              />
              <PlanCard
                name="Master"
                price="R$ 199"
                period="por mês"
                description="Pra quem leva volume. Tudo do Pro + comissão menor + marketing destacado."
                features={["Tudo do Pro", "Destaque no marketplace", "API + integrações", "Suporte prioritário"]}
                commission="15%"
              />
            </div>

            <p className="mt-8 text-center text-xs text-[var(--color-muted)]">
              Detalhe completo em <Link href="/precos" className="text-brand-primary hover:underline">apexy.app/precos</Link> ↗
            </p>
          </div>
        </section>

        {/* Form */}
        <section id="inscrever" className="px-6 md:px-12 py-20 md:py-32 border-t border-[var(--color-border)] bg-[var(--color-bg2)]">
          <div className="max-w-2xl mx-auto">
            <div className="text-center mb-10">
              <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] font-bold rounded-full px-2.5 py-1 bg-brand-primary-soft-15 text-brand-primary border border-brand-primary-soft-30 mb-6">
                Inscrição
              </span>
              <h2 className="font-syne text-3xl md:text-4xl font-extrabold tracking-tight mb-4">
                Quero entrar na Apexy
              </h2>
              <p className="text-base text-[var(--color-muted)] leading-relaxed">
                3 etapas curtas. Em até 2 dias úteis nossa equipe entra em contato pra dar próximos passos.
              </p>
            </div>

            <DoctorLeadForm />
          </div>
        </section>

        {/* FAQ */}
        <section className="px-6 md:px-12 py-16 md:py-24 border-t border-[var(--color-border)]">
          <div className="max-w-3xl mx-auto">
            <h2 className="font-syne text-3xl md:text-4xl font-extrabold tracking-tight mb-10 text-center">
              Perguntas frequentes
            </h2>

            <div className="space-y-3">
              {FAQ.map((item, i) => (
                <details
                  key={i}
                  className="group rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg2)] overflow-hidden hover:border-brand-primary-soft-30 transition-colors"
                >
                  <summary className="cursor-pointer list-none px-5 py-4 flex items-center justify-between gap-4">
                    <h3 className="font-semibold text-base">{item.question}</h3>
                    <span
                      aria-hidden
                      className="shrink-0 size-7 rounded-full bg-brand-primary-soft-15 text-brand-primary inline-flex items-center justify-center text-sm font-bold transition-transform group-open:rotate-45"
                    >
                      +
                    </span>
                  </summary>
                  <div className="px-5 pb-5 text-[var(--color-muted)] text-sm leading-relaxed">
                    {item.answer}
                  </div>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* CTA final */}
        <section className="px-6 md:px-12 py-20 md:py-32 border-t border-[var(--color-border)] text-center">
          <div className="max-w-3xl mx-auto">
            <h2 className="font-syne text-3xl md:text-5xl font-extrabold tracking-tight mb-8 leading-tight">
              Pronto pra parar de gastar tempo em planilha?
            </h2>
            <a
              href="#inscrever"
              className="inline-flex items-center px-8 py-4 rounded-full bg-brand-primary text-[var(--color-on-primary)] font-semibold text-lg hover:opacity-90 transition"
            >
              Quero me inscrever →
            </a>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}

function PlanCard({
  name,
  price,
  period,
  description,
  features,
  commission,
  highlight,
}: {
  name: string;
  price: string;
  period: string;
  description: string;
  features: string[];
  commission: string;
  highlight?: boolean;
}) {
  return (
    <div
      className={`rounded-2xl border p-7 ${
        highlight
          ? "border-brand-primary bg-brand-primary-soft-10"
          : "border-[var(--color-border)] bg-[var(--color-bg2)]"
      }`}
    >
      {highlight && (
        <span className="inline-block px-2.5 py-1 rounded-full bg-brand-primary text-[var(--color-on-primary)] text-[10px] font-mono uppercase tracking-wider font-bold mb-4">
          Mais popular
        </span>
      )}
      <h3 className="font-syne text-2xl font-extrabold mb-1">{name}</h3>
      <div className="mb-4">
        <span className="font-syne text-4xl font-extrabold text-brand-primary">{price}</span>
        <span className="text-sm text-[var(--color-muted)] ml-2">{period}</span>
      </div>
      <p className="text-sm text-[var(--color-muted)] mb-5 leading-relaxed">{description}</p>
      <ul className="space-y-2 mb-5">
        {features.map((f) => (
          <li key={f} className="flex items-start gap-2 text-sm">
            <span className="text-brand-primary shrink-0 mt-0.5">✓</span>
            <span>{f}</span>
          </li>
        ))}
      </ul>
      <div className="pt-4 border-t border-[var(--color-border)] text-xs text-[var(--color-muted)]">
        Comissão marketplace: <strong className="text-[var(--color-text)]">{commission}</strong>
      </div>
    </div>
  );
}
