import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/seo/json-ld";
import {
  aboutPageSchema,
  founderSchema,
  breadcrumbsSchema,
  schemaGraph,
} from "@/lib/seo/json-ld";
import { getPlatformStats, formatStat } from "@/lib/seo/platform-stats";
import { SiteHeader } from "@/components/site/site-header";
import { SiteFooter } from "@/components/site/site-footer";

export const revalidate = 3600;

const TITLE = "Sobre a Apexy Performance — Saúde, treino e nutrição com especialistas verificados";
const DESCRIPTION =
  "Conheça a Apexy: plataforma brasileira que conecta pacientes a nutricionistas, personal trainers e médicos verificados. Missão, valores, founder.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/sobre" },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: "/sobre",
    type: "website",
  },
};

export default async function SobrePage() {
  const stats = await getPlatformStats();
  const foodCountFull = formatStat(stats.foodLibraryCount, "full");
  const exerciseCountFull = formatStat(stats.exerciseCount, "full");

  return (
    <div data-design="2.0" className="min-h-screen bg-app-bg text-text-primary font-body antialiased">
      <JsonLd
        data={schemaGraph([
          aboutPageSchema({
            title: TITLE,
            description: DESCRIPTION,
            url: "/sobre",
          }),
          founderSchema({
            name: "João Gutierrez",
            jobTitle: "Founder & CEO, Apexy Performance",
            bio: "Founder da Apexy Performance, plataforma brasileira de saúde, treino e nutrição. Engenheiro de software focado em IA aplicada a saúde digital. Construindo a infraestrutura que conecta pacientes a profissionais verificados de saúde no Brasil.",
            linkedinUrl: "https://www.linkedin.com/in/joaogutierrez/",
          }),
          breadcrumbsSchema([
            { name: "Início", url: "/" },
            { name: "Sobre", url: "/sobre" },
          ]),
        ])}
      />

      <SiteHeader active="sobre" />

      <main>
        {/* Hero */}
        <section className="px-6 md:px-12 pt-32 pb-16 md:pb-24">
          <div className="max-w-4xl mx-auto text-center">
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] font-bold rounded-full px-2.5 py-1 bg-brand-primary-soft-15 text-brand-primary border border-brand-primary-soft-30 mb-6">
              Nossa história
            </span>
            <h1 className="font-syne text-4xl md:text-6xl lg:text-7xl font-extrabold tracking-tight leading-[1.05] mb-6">
              Construímos o que faltava pra saúde digital{" "}
              <span className="text-brand-primary">no Brasil.</span>
            </h1>
            <p className="text-lg md:text-xl text-[var(--color-muted)] max-w-2xl mx-auto leading-relaxed">
              A Apexy é a plataforma brasileira de saúde, treino e nutrição que conecta pacientes a especialistas verificados — com tecnologia construída pra eliminar a fricção entre quem cuida e quem precisa ser cuidado.
            </p>
          </div>
        </section>

        {/* Por que existimos */}
        <section className="px-6 md:px-12 py-16 md:py-24 border-t border-[var(--color-border)]">
          <div className="max-w-4xl mx-auto">
            <h2 className="font-syne text-3xl md:text-4xl font-extrabold tracking-tight mb-8 text-center">
              Por que existimos
            </h2>
            <div className="space-y-6 text-lg leading-relaxed text-[var(--color-text)]">
              <p>
                Saúde no Brasil ainda é fragmentada. Paciente marca consulta com nutricionista por WhatsApp. Recebe plano alimentar em PDF que esquece em 3 dias. Personal trainer manda treino por Google Docs. Check-in fica no caderno. Cobrança chega por boleto manual. Marketing acontece no Instagram pessoal do profissional.
              </p>
              <p>
                Cada nutricionista, personal trainer e médico que conhecemos junta <strong>7 ferramentas com fita adesiva</strong> pra fazer um trabalho que merece tecnologia integrada. E pra cada paciente, esse caos vira <strong>baixa aderência</strong> ao plano, evolução invisível, resultado abaixo do que poderia ser.
              </p>
              <p>
                A Apexy nasceu pra resolver isso — não com mais uma ferramenta isolada, mas com uma <span className="text-brand-primary font-semibold">plataforma única</span> onde paciente e profissional vivem o cuidado de saúde de ponta a ponta, do agendamento à evolução de longo prazo.
              </p>
            </div>
          </div>
        </section>

        {/* O que construímos */}
        <section className="px-6 md:px-12 py-16 md:py-24 border-t border-[var(--color-border)]">
          <div className="max-w-5xl mx-auto">
            <h2 className="font-syne text-3xl md:text-4xl font-extrabold tracking-tight mb-12 text-center">
              O que construímos
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <ValuePillar
                title="Pra pacientes"
                items={[
                  "Marketplace de profissionais verificados (CRN/CREF/CRM ativos)",
                  "Consulta online via vídeo com agendamento direto",
                  "Plano alimentar individualizado dentro do app",
                  `Treino guiado em 3D com ${exerciseCountFull} exercícios catalogados`,
                  `Registro de refeição por voz em PT-BR (${foodCountFull} alimentos brasileiros)`,
                  "Check-in diário e evolução visível em gráficos",
                  "Copiloto de IA disponível 24h",
                  "Pagamento via PIX, sem fricção",
                ]}
              />
              <ValuePillar
                title="Pra profissionais"
                items={[
                  "Sistema operacional integrado: agenda + prontuário + CRM",
                  "Cobrança via PIX automática com split de comissão",
                  "Marketplace inverso (pacientes te encontram, não o contrário)",
                  "Apex IA: copiloto que ajuda em anamnese, plano alimentar, follow-up",
                  "Marketing automático (lembrete, follow-up, recap semanal)",
                  "Importação de pacientes existentes via CSV",
                  "Receituário e prescrição com assinatura digital",
                  "WhatsApp integrado pra handoff humano",
                ]}
              />
            </div>
          </div>
        </section>

        {/* Como pensamos saúde */}
        <section className="px-6 md:px-12 py-16 md:py-24 border-t border-[var(--color-border)]">
          <div className="max-w-4xl mx-auto">
            <h2 className="font-syne text-3xl md:text-4xl font-extrabold tracking-tight mb-12 text-center">
              Como pensamos saúde
            </h2>

            <div className="space-y-10">
              <Principle
                num="01"
                title="Baseado em evidência, sem dieta da moda"
                body="Plano alimentar é construído por nutricionista CRN ativo, baseado em sua anamnese clínica e sua rotina real. Treino é prescrito por personal trainer CREF, com periodização individual. Não vendemos detox de 30 dias nem 'segredo dos atletas'. Resultado consistente vem de hábito sustentável."
              />
              <Principle
                num="02"
                title="Profissionais verificados, avaliações reais"
                body="Todo profissional na Apexy tem registro ativo no conselho regional validado antes de aparecer no marketplace. Avaliações públicas vêm apenas de pacientes que efetivamente tiveram consulta confirmada — não fake review, não comprada."
              />
              <Principle
                num="03"
                title="Tecnologia que serve o cuidado, não o substitui"
                body="A IA da Apexy (Apex) é copiloto, não médico. Registra refeições por voz, tira dúvidas rápidas, monta sugestões. Mas plano alimentar individualizado, anamnese clínica e acompanhamento contínuo é trabalho humano de profissional registrado. Tecnologia potencializa o profissional, não substitui."
              />
              <Principle
                num="04"
                title="Transparência total em preço, dados e processo"
                body="Você vê o preço de cada profissional antes de agendar. Sabe exatamente quanto a Apexy retém como comissão (publicado nos termos). Tem acesso e controle total sobre seus dados de saúde — pode exportar, revogar consentimento ou excluir conta a qualquer momento (LGPD)."
              />
              <Principle
                num="05"
                title="Brasileiro, pra brasileiro"
                body={`${foodCountFull} alimentos brasileiros catalogados (TACO + marcas BR). Registro de refeição por voz em português natural. Pagamento via PIX. Suporte humano via WhatsApp. Não é app americano traduzido — é construído desde o primeiro byte pra realidade brasileira.`}
              />
            </div>
          </div>
        </section>

        {/* Quem está por trás */}
        <section className="px-6 md:px-12 py-16 md:py-24 border-t border-[var(--color-border)]">
          <div className="max-w-4xl mx-auto">
            <h2 className="font-syne text-3xl md:text-4xl font-extrabold tracking-tight mb-12 text-center">
              Quem está por trás
            </h2>

            <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg2)] p-8 md:p-10">
              <div className="flex flex-col md:flex-row gap-8 items-start">
                <div className="size-24 md:size-28 rounded-full bg-gradient-to-br from-brand-primary-soft-30 to-brand-primary-soft-10 flex items-center justify-center font-syne text-3xl font-extrabold text-brand-primary shrink-0">
                  JG
                </div>
                <div className="flex-1">
                  <h3 className="font-syne text-2xl font-extrabold mb-1">João Gutierrez</h3>
                  <p className="text-sm text-brand-primary font-mono uppercase tracking-wider mb-4">
                    Founder &amp; CEO
                  </p>
                  <p className="text-base text-[var(--color-text)] leading-relaxed mb-4">
                    Engenheiro de software focado em IA aplicada à saúde digital. Construindo a infraestrutura que conecta pacientes a profissionais verificados de saúde no Brasil. Acredita que tecnologia bem desenhada deve liberar o profissional de saúde pra fazer o que sabe melhor — cuidar — e dar ao paciente clareza absoluta sobre sua própria evolução.
                  </p>
                  <div className="flex flex-wrap gap-3">
                    <a
                      href="https://www.linkedin.com/in/joaogutierrez/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center px-3 py-1.5 text-sm text-[var(--color-muted)] hover:text-brand-primary border border-[var(--color-border)] rounded-full transition-colors"
                    >
                      LinkedIn →
                    </a>
                  </div>
                </div>
              </div>
            </div>

            <p className="text-sm text-[var(--color-muted)] mt-8 leading-relaxed">
              A equipe Apexy cresce conforme a plataforma escala. Estamos em fase inicial — operação enxuta, foco máximo em qualidade da experiência. Profissionais de saúde (nutricionistas, personal trainers, médicos) que atendem na plataforma são parceiros verificados, não funcionários da Apexy.
            </p>
          </div>
        </section>

        {/* Compromisso */}
        <section className="px-6 md:px-12 py-16 md:py-24 border-t border-[var(--color-border)]">
          <div className="max-w-4xl mx-auto">
            <h2 className="font-syne text-3xl md:text-4xl font-extrabold tracking-tight mb-12 text-center">
              Nosso compromisso
            </h2>

            <ul className="space-y-4">
              <Commitment text="Profissionais com CRN/CREF/CRM ativo no conselho — validado antes de aparecer no marketplace." />
              <Commitment text="Avaliações verificadas — apenas pacientes que tiveram consulta confirmada podem avaliar." />
              <Commitment text="Conformidade total com LGPD — você é dono dos seus dados de saúde, exportáveis e removíveis a qualquer momento." />
              <Commitment text="Preços transparentes — cada profissional define e exibe publicamente o valor da consulta antes do agendamento." />
              <Commitment text="Comissão publicada — você sabe exatamente quanto a Apexy retém de cada transação (definido nos termos)." />
              <Commitment text="Suporte humano brasileiro — atendimento via WhatsApp em horário comercial." />
              <Commitment text="Código de conduta — denúncias de mal atendimento são revisadas e profissional é descredenciado se confirmado." />
            </ul>
          </div>
        </section>

        {/* CTA final */}
        <section className="px-6 md:px-12 py-20 md:py-32 border-t border-[var(--color-border)] text-center">
          <div className="max-w-3xl mx-auto">
            <h2 className="font-syne text-3xl md:text-5xl font-extrabold tracking-tight mb-8 leading-tight">
              A plataforma está aberta. Você decide como entra.
            </h2>
            <div className="flex flex-wrap gap-4 justify-center">
              <Link
                href="/nutricionistas"
                className="inline-flex items-center px-7 py-3.5 rounded-full bg-brand-primary text-[var(--color-on-primary)] font-semibold hover:opacity-90 transition"
              >
                Encontrar um profissional →
              </Link>
              <Link
                href="/contato"
                className="inline-flex items-center px-6 py-3.5 rounded-full border border-[var(--color-border)] text-[var(--color-text)] hover:border-brand-primary-soft-30 transition"
              >
                Falar com a equipe
              </Link>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}

function ValuePillar({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg2)] p-7 md:p-8">
      <h3 className="font-syne text-2xl font-extrabold mb-5 text-brand-primary">{title}</h3>
      <ul className="space-y-3">
        {items.map((item, i) => (
          <li key={i} className="flex items-start gap-3 text-sm md:text-base text-[var(--color-text)]">
            <span className="text-brand-primary shrink-0 mt-0.5">→</span>
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Principle({ num, title, body }: { num: string; title: string; body: string }) {
  return (
    <div className="grid grid-cols-[auto_1fr] gap-6 md:gap-10 items-start">
      <span className="font-syne text-2xl md:text-3xl font-extrabold text-brand-primary opacity-50">
        {num}
      </span>
      <div>
        <h3 className="font-syne text-xl md:text-2xl font-bold mb-3">{title}</h3>
        <p className="text-base text-[var(--color-muted)] leading-relaxed">{body}</p>
      </div>
    </div>
  );
}

function Commitment({ text }: { text: string }) {
  return (
    <li className="flex items-start gap-4 p-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg2)]">
      <span className="size-7 rounded-full bg-brand-primary-soft-15 text-brand-primary inline-flex items-center justify-center shrink-0 font-bold">
        ✓
      </span>
      <span className="text-base text-[var(--color-text)] leading-relaxed">{text}</span>
    </li>
  );
}

