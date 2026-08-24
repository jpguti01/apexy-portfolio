import type { Metadata } from "next";
import Link from "next/link";
import { getLocale } from "next-intl/server";
import { JsonLd } from "@/components/seo/json-ld";
import { SiteHeader } from "@/components/site/site-header";
import { SiteFooter } from "@/components/site/site-footer";
import { getServerCountry } from "@/lib/geo/server";
import { formatSubscriptionPrice, resolveSubscriptionPrice } from "@/lib/pricing/catalog";
import { languageAlternatesFor } from "@/lib/seo/markets";
import {
  webPageSchema,
  breadcrumbsSchema,
  faqSchema,
  schemaGraph,
} from "@/lib/seo/json-ld";

const TITLE = "Precos - Apexy Performance | Planos para profissionais e pacientes";
const DESCRIPTION =
  "Planos Apexy: paciente com Free, Pro R$ 149/mes e Master Duo R$ 299/mes; profissional com Free, Pro R$ 79/mes e Master R$ 199/mes.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: {
    canonical: "/precos",
    languages: languageAlternatesFor("pricing"),
  },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: "/precos",
    type: "website",
  },
};

const FAQ = [
  {
    question: "Quanto custa pra paciente usar a Apexy?",
    answer:
      "Pra paciente, o Free e gratuito e ja entrega uma base inicial por IA. O Pro custa R$ 149/mes e conecta 1 especialista. O Master Duo custa R$ 299/mes e inclui 2 especialistas. Especialistas Top ou consultas avulsas podem ter checkout separado antes da confirmacao.",
  },
  {
    question: "Como funciona a comissão de marketplace pra profissionais?",
    answer:
      "Free e Pro: Apexy retém 30% do valor da consulta. Master: 15%. Comissão é descontada automaticamente do pagamento recebido dentro da Apexy. A parte do profissional fica no saldo interno e é repassada por PIX no ciclo automático configurado. Não há taxas adicionais nem cobranças surpresa.",
  },
  {
    question: "Posso começar no Free e fazer upgrade depois?",
    answer:
      "Sim. Free dura pra sempre (sem trial expirando). Upgrade pra Pro, Master Duo ou especialista Top e a qualquer momento via dashboard. Downgrade tambem e permitido, sem fidelidade.",
  },
  {
    question: "Existe desconto pro plano anual?",
    answer:
      "Sim. Para pacientes, Pro anual fica R$ 1.490/ano e Master Duo anual fica R$ 2.990/ano. Para profissionais, Pro e Master seguem a tabela da area profissional com o mesmo desconto anual aplicado no checkout.",
  },
  {
    question: "O que está incluído em todos os planos (mesmo Free)?",
    answer:
      "Tabela TACO completa (alimentos oficiais brasileiros), agenda integrada, cobrança PIX automática, prontuário eletrônico, marketplace público (listagem grátis), 377 exercícios em 3D, registro de refeição por voz pelo paciente. Pro/Master desbloqueiam marcas BR (10k+ alimentos), Apex IA copiloto, conteúdo automatizado e ferramentas Pro.",
  },
  {
    question: "Como é a cobrança da mensalidade Pro/Master?",
    answer:
      "Cobrança recorrente mensal via PIX automático ou cartão de crédito. Sem letra miúda — você vê o valor exato antes de assinar. Cancelamento a qualquer momento via dashboard, com efeito imediato (proporcional ao período).",
  },
  {
    question: "E se eu cancelar Pro/Master? Perco os dados?",
    answer:
      "Não. Seus pacientes, prontuários, planos alimentares e treinos ficam preservados. Você volta pra Free e perde acesso apenas às features Pro/Master (marcas BR, IA avançada, conteúdo automático). Exportação completa em PDF/CSV disponível a qualquer momento.",
  },
  {
    question: "Tem garantia ou trial?",
    answer:
      "Pro e Master têm 14 dias de teste grátis (sem cobrar cartão durante o trial). Se cancelar antes do dia 14, zero custo. Após 14 dias, primeiro mês cobrado. Cancelamento a qualquer momento, sem multa.",
  },
];

const PATIENT_FEATURES = [
  "Free gratuito pra sempre",
  "Onboarding escolhe 1 dieta base por IA",
  "Onboarding escolhe 1 treino base por IA",
  "Pro com 1 especialista dedicado",
  "Master Duo com 2 especialistas integrados",
  "Especialista Top como add-on premium",
  "Check-in, agua e progresso conectados",
  "Checkout com PIX, boleto ou cartao",
];

export default async function PrecosPage() {
  const locale = await getLocale();
  const country = await getServerCountry();
  const proPrice = resolveSubscriptionPrice({
    audience: "doctor",
    tier: "pro",
    period: "monthly",
    country,
  });
  const masterPrice = resolveSubscriptionPrice({
    audience: "doctor",
    tier: "master",
    period: "monthly",
    country,
  });

  return (
    <div data-design="2.0" className="min-h-screen bg-app-bg text-text-primary font-body antialiased">
      <JsonLd
        data={schemaGraph([
          webPageSchema({
            title: TITLE,
            description: DESCRIPTION,
            url: "/precos",
          }),
          breadcrumbsSchema([
            { name: "Início", url: "/" },
            { name: "Preços", url: "/precos" },
          ]),
          faqSchema(FAQ),
        ])}
      />

      <SiteHeader />

      <main>
        {/* Hero */}
        <section className="px-6 md:px-12 pt-32 pb-12">
          <div className="max-w-4xl mx-auto text-center">
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] font-bold rounded-full px-2.5 py-1 bg-brand-primary-soft-15 text-brand-primary border border-brand-primary-soft-30 mb-6">
              Preços
            </span>
            <h1 className="font-syne text-4xl md:text-6xl font-extrabold tracking-tight leading-[1.05] mb-6">
              Sem letra miúda.{" "}
              <span className="text-brand-primary">Sem fidelidade.</span>
            </h1>
            <p className="text-lg md:text-xl text-[var(--color-muted)] max-w-2xl mx-auto leading-relaxed">
              Planos transparentes pra pacientes e profissionais. Cancele a qualquer momento, sem multa.
            </p>
          </div>
        </section>

        {/* Patient section */}
        <section className="px-6 md:px-12 py-12 md:py-16">
          <div className="max-w-3xl mx-auto">
            <div className="rounded-3xl border border-brand-primary-soft-30 bg-brand-primary-soft-10 p-8 md:p-12">
              <div className="text-center mb-8">
                <span className="inline-block px-3 py-1 rounded-full bg-brand-primary text-[var(--color-on-primary)] text-[10px] font-mono uppercase tracking-wider font-bold mb-4">
                  Pra paciente
                </span>
                <h2 className="font-syne text-3xl md:text-4xl font-extrabold mb-3">
                  Free gratis. Pro e Master Duo quando fizer sentido.
                </h2>
                <p className="text-[var(--color-muted)] text-base leading-relaxed max-w-xl mx-auto">
                  Voce comeca com uma base inicial por IA. Quando quiser acompanhamento humano, Pro conecta 1 especialista e Master Duo integra 2 especialistas no mesmo plano.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-8">
                {PATIENT_FEATURES.map((f) => (
                  <div key={f} className="flex items-start gap-2 text-sm">
                    <span className="text-brand-primary shrink-0 mt-0.5">✓</span>
                    <span>{f}</span>
                  </div>
                ))}
              </div>

              <div className="text-center">
                <Link
                  href="/planos"
                  className="inline-flex items-center px-6 py-3 rounded-full bg-brand-primary text-[var(--color-on-primary)] font-semibold text-sm hover:opacity-90 transition"
                >
                  Ver planos do paciente
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Professional plans */}
        <section className="px-6 md:px-12 py-16 md:py-24 border-t border-[var(--color-border)]">
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-12">
              <h2 className="font-syne text-3xl md:text-4xl font-extrabold tracking-tight mb-4">
                Pra profissionais
              </h2>
              <p className="text-[var(--color-muted)] text-base md:text-lg max-w-2xl mx-auto leading-relaxed">
                3 planos pra quem atende profissionalmente. Comissão de marketplace transparente. Sem taxas escondidas.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <ProPlan
                name="Free"
                price="R$ 0"
                period="pra sempre"
                description="Comece sem custo. Tabela TACO, agenda, cobrança PIX, marketplace público."
                commission="30%"
                cta={{ label: "Começar grátis", href: "/signup-pro" }}
                features={[
                  "Tabela TACO oficial (alimentos BR genéricos)",
                  "Agenda + cobrança PIX integrada",
                  "Até 10 pacientes ativos",
                  "Prontuário eletrônico",
                  "Marketplace público",
                  "Treino guiado em 3D",
                  "Suporte por email",
                ]}
              />

              <ProPlan
                name="Pro"
                price={formatSubscriptionPrice(proPrice, locale)}
                period="por mês"
                description="Pra quem já atende profissionalmente. Marcas brasileiras + IA avançada."
                commission="30%"
                highlight
                cta={{ label: "Começar Pro", href: "/signup-pro?plan=pro" }}
                features={[
                  "Tudo do Free",
                  "10.000+ alimentos com marcas BR (Vigor, Sadia, Nestlé)",
                  "Pacientes ilimitados",
                  "Apex IA — copiloto pra anamnese e follow-up",
                  "Conteúdo automatizado (recap semanal, lembretes)",
                  "Importação de pacientes via CSV",
                  "Suporte prioritário",
                ]}
              />

              <ProPlan
                name="Master"
                price={formatSubscriptionPrice(masterPrice, locale)}
                period="por mês"
                description="Pra quem leva volume e quer comissão reduzida. Tudo do Pro + destaque."
                commission="15%"
                cta={{ label: "Começar Master", href: "/signup-pro?plan=master" }}
                features={[
                  "Tudo do Pro",
                  "Comissão marketplace 15% (vs 30%)",
                  "Destaque no marketplace (top de busca)",
                  "Selo verificado premium",
                  "API + integrações terceiros",
                  "Apex IA Admin (analytics pacientes)",
                  "Account manager dedicado",
                ]}
              />
            </div>

            <p className="text-center text-sm text-[var(--color-muted)] mt-8">
              <strong>Plano anual:</strong> 17% off (~2 meses grátis) — desconto aplicado no checkout
            </p>
          </div>
        </section>

        {/* Calculadora */}
        <section className="px-6 md:px-12 py-16 md:py-24 border-t border-[var(--color-border)]">
          <div className="max-w-3xl mx-auto">
            <div className="rounded-3xl border border-[var(--color-border)] bg-[var(--color-bg2)] p-8 md:p-12">
              <h2 className="font-syne text-2xl md:text-3xl font-extrabold mb-4 text-center">
                Quanto você ganha como nutri Apexy
              </h2>
              <p className="text-center text-[var(--color-muted)] mb-8 text-sm">
                Exemplo conservador — 20 consultas/mês a R$ 150 cada
              </p>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <CalcBox
                  label="Free / Pro (30%)"
                  total="R$ 3.000"
                  apexy="R$ 900"
                  you="R$ 2.100"
                />
                <CalcBox
                  label="Master (15%)"
                  total="R$ 3.000"
                  apexy="R$ 450"
                  you="R$ 2.550"
                  highlight
                />
                <CalcBox
                  label="Diferença"
                  total="—"
                  apexy="—"
                  you="+R$ 450/mês"
                  difference
                />
              </div>

              <p className="text-xs text-[var(--color-muted)] text-center mt-6 leading-relaxed">
                Master compensa se você bate <strong className="text-brand-primary">R$ 200/mês em economia de comissão</strong> (~14 consultas R$ 150/mês). Pra volumes maiores, ROI é exponencial.
              </p>
            </div>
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
              Pronto pra começar?
            </h2>
            <div className="flex flex-wrap gap-3 justify-center">
              <Link
                href="/para-profissionais"
                className="inline-flex items-center px-7 py-3.5 rounded-full bg-brand-primary text-[var(--color-on-primary)] font-semibold hover:opacity-90 transition"
              >
                Sou profissional →
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center px-6 py-3.5 rounded-full border border-[var(--color-border)] text-[var(--color-text)] hover:border-brand-primary-soft-30 transition"
              >
                Sou paciente
              </Link>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}

function ProPlan({
  name,
  price,
  period,
  description,
  features,
  commission,
  cta,
  highlight,
}: {
  name: string;
  price: string;
  period: string;
  description: string;
  features: string[];
  commission: string;
  cta: { label: string; href: string };
  highlight?: boolean;
}) {
  return (
    <div
      className={`rounded-2xl border p-7 flex flex-col ${
        highlight
          ? "border-brand-primary bg-brand-primary-soft-10"
          : "border-[var(--color-border)] bg-[var(--color-bg2)]"
      }`}
    >
      {highlight && (
        <span className="inline-block px-2.5 py-1 rounded-full bg-brand-primary text-[var(--color-on-primary)] text-[10px] font-mono uppercase tracking-wider font-bold mb-4 self-start">
          Mais popular
        </span>
      )}
      <h3 className="font-syne text-2xl font-extrabold mb-1">{name}</h3>
      <div className="mb-4">
        <span className="font-syne text-5xl font-extrabold text-brand-primary">
          {price}
        </span>
        <span className="text-sm text-[var(--color-muted)] ml-2 align-baseline">{period}</span>
      </div>
      <p className="text-sm text-[var(--color-muted)] mb-6 leading-relaxed">{description}</p>
      <ul className="space-y-2.5 mb-6 flex-1">
        {features.map((f) => (
          <li key={f} className="flex items-start gap-2 text-sm">
            <span className="text-brand-primary shrink-0 mt-0.5">✓</span>
            <span className="leading-snug">{f}</span>
          </li>
        ))}
      </ul>
      <div className="pt-4 border-t border-[var(--color-border)] mb-5 text-xs text-[var(--color-muted)]">
        Comissão marketplace: <strong className="text-[var(--color-text)]">{commission}</strong>
      </div>
      <Link
        href={cta.href}
        className={`text-center py-3 rounded-full font-semibold text-sm transition ${
          highlight
            ? "bg-brand-primary text-[var(--color-on-primary)] hover:opacity-90"
            : "border border-[var(--color-border)] hover:border-brand-primary-soft-30"
        }`}
      >
        {cta.label}
      </Link>
    </div>
  );
}

function CalcBox({
  label,
  total,
  apexy,
  you,
  highlight,
  difference,
}: {
  label: string;
  total: string;
  apexy: string;
  you: string;
  highlight?: boolean;
  difference?: boolean;
}) {
  return (
    <div
      className={`rounded-2xl border p-5 ${
        highlight
          ? "border-brand-primary bg-brand-primary-soft-10"
          : difference
            ? "border-brand-primary-soft-30 bg-[var(--color-bg)]"
            : "border-[var(--color-border)] bg-[var(--color-bg)]"
      }`}
    >
      <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--color-muted)] mb-3">
        {label}
      </p>
      {!difference && (
        <>
          <p className="text-xs text-[var(--color-muted)] mb-1">Recebido bruto:</p>
          <p className="font-syne font-bold text-base mb-2">{total}</p>
          <p className="text-xs text-[var(--color-muted)] mb-1">Comissão Apexy:</p>
          <p className="font-mono text-sm text-[var(--color-muted)] mb-3">{apexy}</p>
          <p className="text-xs text-[var(--color-muted)] mb-1">Você recebe:</p>
        </>
      )}
      <p
        className={`font-syne font-extrabold ${
          highlight || difference ? "text-brand-primary text-2xl" : "text-xl"
        }`}
      >
        {you}
      </p>
    </div>
  );
}
