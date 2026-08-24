import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/seo/json-ld";
import {
  contactPageSchema,
  breadcrumbsSchema,
  schemaGraph,
} from "@/lib/seo/json-ld";
import { SUPPORT, SOCIAL } from "@/lib/seo/site";
import { SiteHeader } from "@/components/site/site-header";
import { SiteFooter } from "@/components/site/site-footer";
import { ApexyIconBadge } from "@/components/brand/apexy-icon-badge";
import { Handshake, Mail, MessageCircle, Newspaper, Scale, ShieldCheck, type LucideIcon } from "lucide-react";

const TITLE = "Contato — Apexy Performance | Fale com a equipe";
const DESCRIPTION =
  "Fale com a equipe Apexy. WhatsApp de suporte, email de contato, parcerias e imprensa. Atendimento humano brasileiro, segunda a sexta.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/contato" },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: "/contato",
    type: "website",
  },
};

const WHATSAPP_URL = `https://wa.me/${SUPPORT.whatsapp}?text=${encodeURIComponent(
  "Olá Apexy! Quero saber mais.",
)}`;

export default function ContatoPage() {
  return (
    <div data-design="2.0" className="min-h-screen bg-app-bg text-text-primary font-body antialiased">
      <JsonLd
        data={schemaGraph([
          contactPageSchema({
            title: TITLE,
            description: DESCRIPTION,
            url: "/contato",
          }),
          breadcrumbsSchema([
            { name: "Início", url: "/" },
            { name: "Contato", url: "/contato" },
          ]),
        ])}
      />

      <SiteHeader active="contato" />

      <main>
        {/* Hero */}
        <section className="px-6 md:px-12 pt-32 pb-16">
          <div className="max-w-4xl mx-auto text-center">
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] font-bold rounded-full px-2.5 py-1 bg-brand-primary-soft-15 text-brand-primary border border-brand-primary-soft-30 mb-6">
              Contato
            </span>
            <h1 className="font-syne text-4xl md:text-6xl font-extrabold tracking-tight leading-[1.05] mb-6">
              Vamos <span className="text-brand-primary">conversar.</span>
            </h1>
            <p className="text-lg md:text-xl text-[var(--color-muted)] max-w-2xl mx-auto leading-relaxed">
              Quer agendar consulta, virar profissional Apexy, fechar parceria ou cobrir uma matéria? Os canais certos estão abaixo.
            </p>
          </div>
        </section>

        {/* Canais de contato */}
        <section className="px-6 md:px-12 py-12 md:py-16 border-t border-[var(--color-border)]">
          <div className="max-w-5xl mx-auto">
            <h2 className="font-syne text-2xl md:text-3xl font-extrabold tracking-tight mb-10 text-center">
              Canais de contato
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <ContactCard
                icon={MessageCircle}
                title="WhatsApp"
                subtitle="Suporte rápido"
                description="Resposta em horário comercial (seg-sex, 9h-18h, horário de Brasília). Tudo via WhatsApp Business — sem call center."
                actionLabel="Abrir conversa"
                actionHref={WHATSAPP_URL}
                external
              />

              <ContactCard
                icon={Mail}
                title="Email geral"
                subtitle="ola@apexy.app"
                description="Dúvidas, sugestões, feedback de produto. Resposta em até 1 dia útil."
                actionLabel="Enviar email"
                actionHref="mailto:ola@apexy.app"
                external
              />

              <ContactCard
                icon={Handshake}
                title="Parcerias"
                subtitle="parcerias@apexy.app"
                description="Profissional de saúde querendo entrar no marketplace, clínica/academia querendo white-label, integrações com sistemas terceiros."
                actionLabel="Enviar proposta"
                actionHref="mailto:parcerias@apexy.app"
                external
              />

              <ContactCard
                icon={Newspaper}
                title="Imprensa"
                subtitle="imprensa@apexy.app"
                description="Jornalistas e influencers cobrindo healthtech, saúde digital, telessaúde. Press kit + entrevistas com founder sob agendamento."
                actionLabel="Solicitar press kit"
                actionHref="mailto:imprensa@apexy.app"
                external
              />

              <ContactCard
                icon={ShieldCheck}
                title="Segurança"
                subtitle="seguranca@apexy.app"
                description="Reportar vulnerabilidade de segurança ou incidente. Triamos em até 24h. Pesquisadores são reconhecidos publicamente (com consentimento)."
                actionLabel="Reportar"
                actionHref="mailto:seguranca@apexy.app"
                external
              />

              <ContactCard
                icon={Scale}
                title="LGPD / Privacidade"
                subtitle="privacidade@apexy.app"
                description="Exercer direitos LGPD: acesso, exportação ou exclusão de dados. Atendimento em até 15 dias úteis (prazo legal)."
                actionLabel="Solicitar"
                actionHref="mailto:privacidade@apexy.app"
                external
              />
            </div>
          </div>
        </section>

        {/* Onde atendemos */}
        <section className="px-6 md:px-12 py-16 md:py-24 border-t border-[var(--color-border)]">
          <div className="max-w-4xl mx-auto">
            <h2 className="font-syne text-2xl md:text-3xl font-extrabold tracking-tight mb-8 text-center">
              Onde atendemos
            </h2>

            <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg2)] p-7 md:p-10">
              <p className="text-lg leading-relaxed text-[var(--color-text)] mb-6">
                A Apexy é uma <strong className="text-brand-primary">plataforma 100% digital</strong>, sem consultório físico aberto ao público.
              </p>
              <p className="text-base leading-relaxed text-[var(--color-muted)] mb-6">
                Atendemos paciente e profissional em <strong>todo o território brasileiro</strong>. A consulta com nutricionista, personal trainer ou médico acontece por vídeo dentro do app — você se conecta de qualquer cidade.
              </p>
              <p className="text-base leading-relaxed text-[var(--color-muted)]">
                A empresa está sediada em São Bernardo do Campo, São Paulo. Visitas presenciais à sede são apenas sob agendamento prévio (parcerias, imprensa).
              </p>
            </div>
          </div>
        </section>

        {/* Redes sociais */}
        <section className="px-6 md:px-12 py-16 md:py-24 border-t border-[var(--color-border)]">
          <div className="max-w-4xl mx-auto">
            <h2 className="font-syne text-2xl md:text-3xl font-extrabold tracking-tight mb-8 text-center">
              Onde estamos
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <SocialCard
                name="Instagram"
                handle="@apexyperformance"
                href={SOCIAL.instagram}
                description="Conteúdo de saúde, treino e nutrição. Posts diários, lives semanais."
              />
              <SocialCard
                name="LinkedIn"
                handle="apexyperformance"
                href={SOCIAL.linkedin}
                description="Atualizações institucionais, casos de uso, vagas, parcerias B2B."
              />
              <SocialCard
                name="TikTok"
                handle="@apexyperformance"
                href={SOCIAL.tiktok}
                description="Vídeos curtos de educação em saúde + bastidores da plataforma."
              />
            </div>
          </div>
        </section>

        {/* CTA final */}
        <section className="px-6 md:px-12 py-20 md:py-28 border-t border-[var(--color-border)] text-center">
          <div className="max-w-3xl mx-auto">
            <h2 className="font-syne text-2xl md:text-4xl font-extrabold tracking-tight mb-8 leading-tight">
              Prefere começar diretamente?
            </h2>
            <div className="flex flex-wrap gap-4 justify-center">
              <Link
                href="/nutricionistas"
                className="inline-flex items-center px-7 py-3.5 rounded-full bg-brand-primary text-[var(--color-on-primary)] font-semibold hover:opacity-90 transition"
              >
                Encontrar um profissional →
              </Link>
              <Link
                href="/sobre"
                className="inline-flex items-center px-6 py-3.5 rounded-full border border-[var(--color-border)] text-[var(--color-text)] hover:border-brand-primary-soft-30 transition"
              >
                Conhecer a Apexy
              </Link>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}

function ContactCard({
  icon,
  title,
  subtitle,
  description,
  actionLabel,
  actionHref,
  external,
}: {
  icon: LucideIcon;
  title: string;
  subtitle: string;
  description: string;
  actionLabel: string;
  actionHref: string;
  external?: boolean;
}) {
  return (
    <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg2)] p-6 hover:border-brand-primary-soft-30 transition-colors">
      <div className="flex items-start gap-4 mb-4">
        <ApexyIconBadge icon={icon} size="xl" tone="lime" />
        <div className="flex-1 min-w-0">
          <h3 className="font-syne text-xl font-bold leading-tight">{title}</h3>
          <p className="text-sm text-brand-primary font-mono mt-0.5">{subtitle}</p>
        </div>
      </div>
      <p className="text-sm text-[var(--color-muted)] leading-relaxed mb-5">{description}</p>
      <a
        href={actionHref}
        {...(external && { target: "_blank", rel: "noopener noreferrer" })}
        className="inline-flex items-center text-sm font-semibold text-brand-primary hover:underline"
      >
        {actionLabel} →
      </a>
    </div>
  );
}

function SocialCard({
  name,
  handle,
  href,
  description,
}: {
  name: string;
  handle: string;
  href: string;
  description: string;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="block rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg2)] p-6 hover:border-brand-primary-soft-30 transition-colors"
    >
      <h3 className="font-syne text-lg font-bold mb-1">{name}</h3>
      <p className="text-sm text-brand-primary font-mono mb-3">{handle}</p>
      <p className="text-sm text-[var(--color-muted)] leading-relaxed">{description}</p>
    </a>
  );
}
