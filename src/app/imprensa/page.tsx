import type { Metadata } from "next";
import Image from "next/image";
import { JsonLd } from "@/components/seo/json-ld";
import {
  webPageSchema,
  breadcrumbsSchema,
  schemaGraph,
} from "@/lib/seo/json-ld";
import { SUPPORT, SOCIAL } from "@/lib/seo/site";
import { getPlatformStats, formatStat } from "@/lib/seo/platform-stats";
import { SiteHeader } from "@/components/site/site-header";
import { SiteFooter } from "@/components/site/site-footer";

// ISR — pagina static, regenera de 1h em 1h pra refletir mudancas no DB
export const revalidate = 3600;

const TITLE = "Imprensa — Apexy Performance | Press Kit + Materiais";
const DESCRIPTION =
  "Press kit oficial da Apexy Performance. Logos, screenshots, founder bio, números-chave e contato para jornalistas, podcasts e parcerias de mídia.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/imprensa" },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: "/imprensa",
    type: "website",
  },
};

function buildKeyFacts(stats: { foodLibraryCount: number; exerciseCount: number; verifiedDoctorsCount: number }) {
  return [
    { label: "Fundada em", value: "2026" },
    { label: "Sede", value: "São Bernardo do Campo, SP" },
    { label: "Atendimento", value: "Todo Brasil" },
    { label: "Setor", value: "Healthtech / Telessaúde" },
    { label: "Modelo", value: "Marketplace + SaaS" },
    { label: "Alimentos catalogados", value: formatStat(stats.foodLibraryCount, "approximate") },
    { label: "Exercícios em 3D", value: formatStat(stats.exerciseCount, "approximate") },
    { label: "Pagamento", value: "PIX nativo" },
  ];
}

const BRAND_ASSETS = [
  {
    name: "Wordmark Apexy (PNG transparente)",
    description: "Logo principal com fundo transparente, para uso em mídia digital",
    href: "/brand/apexy-wordmark-t.png",
    filename: "apexy-wordmark-t.png",
  },
  {
    name: "Wordmark Apexy (PNG com fundo)",
    description: "Logo principal com fundo escuro, ideal para apresentações",
    href: "/brand/apexy-wordmark.png",
    filename: "apexy-wordmark.png",
  },
  {
    name: "Símbolo Apexy (SVG)",
    description: "Apenas o ícone, formato vetorial editável",
    href: "/brand/apexy-symbol.svg",
    filename: "apexy-symbol.svg",
  },
  {
    name: "Ícone Apexy 1024×1024 (PNG)",
    description: "Ícone alta resolução para ferramentas / favicon / app stores",
    href: "/brand/apexy-icon.png",
    filename: "apexy-icon.png",
  },
];

const BRAND_COLORS = [
  { name: "Lime (primary)", hex: "#d4f56a", swatch: "bg-[#d4f56a]" },
  { name: "Orange (accent)", hex: "#f5874a", swatch: "bg-[#f5874a]" },
  { name: "Purple (premium)", hex: "#b57cf5", swatch: "bg-[#b57cf5]" },
  { name: "Warm Dark", hex: "#1a1a1f", swatch: "bg-[#1a1a1f] border border-white/10" },
  { name: "Text Primary", hex: "#f4f1ea", swatch: "bg-[#f4f1ea]" },
];

const FOUNDER = {
  name: "João Gutierrez",
  title: "Founder & CEO, Apexy Performance",
  bio: "Engenheiro de software focado em IA aplicada à saúde digital. Construindo a infraestrutura que conecta pacientes a profissionais verificados de saúde no Brasil. Disponível para entrevistas sobre healthtech, saúde digital brasileira, IA em saúde e marketplace de profissionais.",
  linkedin: "https://www.linkedin.com/in/joaogutierrez/",
};

export default async function ImprensaPage() {
  const stats = await getPlatformStats();
  const keyFacts = buildKeyFacts(stats);
  const foodCountFmt = formatStat(stats.foodLibraryCount, "approximate");
  const exerciseCountFmt = formatStat(stats.exerciseCount, "approximate");

  return (
    <div data-design="2.0" className="min-h-screen bg-app-bg text-text-primary font-body antialiased">
      <JsonLd
        data={schemaGraph([
          webPageSchema({
            title: TITLE,
            description: DESCRIPTION,
            url: "/imprensa",
          }),
          breadcrumbsSchema([
            { name: "Início", url: "/" },
            { name: "Imprensa", url: "/imprensa" },
          ]),
        ])}
      />

      <SiteHeader />

      <main>
        {/* Hero */}
        <section className="px-6 md:px-12 pt-32 pb-16">
          <div className="max-w-4xl mx-auto text-center">
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] font-bold rounded-full px-2.5 py-1 bg-brand-primary-soft-15 text-brand-primary border border-brand-primary-soft-30 mb-6">
              Press Kit
            </span>
            <h1 className="font-syne text-4xl md:text-6xl font-extrabold tracking-tight leading-[1.05] mb-6">
              Imprensa &amp; <span className="text-brand-primary">Mídia</span>
            </h1>
            <p className="text-lg md:text-xl text-[var(--color-muted)] max-w-2xl mx-auto leading-relaxed">
              Materiais oficiais da Apexy Performance para jornalistas, podcasts, criadores de conteúdo e parcerias de mídia. Tudo aqui é livre para uso editorial.
            </p>
            <div className="mt-10 flex flex-wrap gap-3 justify-center">
              <a
                href="mailto:imprensa@apexy.app?subject=Press%20-%20Apexy%20Performance"
                className="inline-flex items-center px-6 py-3 rounded-full bg-brand-primary text-[var(--color-on-primary)] font-semibold text-sm hover:opacity-90 transition"
              >
                Contato imprensa →
              </a>
              <a
                href="#assets"
                className="inline-flex items-center px-5 py-3 rounded-full border border-[var(--color-border)] text-[var(--color-text)] hover:border-brand-primary-soft-30 text-sm transition"
              >
                Baixar assets ↓
              </a>
            </div>
          </div>
        </section>

        {/* Fatos rápidos */}
        <section className="px-6 md:px-12 py-16 md:py-20 border-t border-[var(--color-border)]">
          <div className="max-w-5xl mx-auto">
            <h2 className="font-syne text-2xl md:text-3xl font-extrabold tracking-tight mb-10 text-center">
              Apexy em números
            </h2>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {keyFacts.map((fact) => (
                <div
                  key={fact.label}
                  className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg2)] p-5"
                >
                  <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--color-muted)] mb-2">
                    {fact.label}
                  </p>
                  <p className="font-syne text-xl md:text-2xl font-extrabold leading-tight">
                    {fact.value}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Boilerplate / sobre */}
        <section className="px-6 md:px-12 py-16 md:py-20 border-t border-[var(--color-border)]">
          <div className="max-w-4xl mx-auto">
            <h2 className="font-syne text-2xl md:text-3xl font-extrabold tracking-tight mb-8 text-center">
              Sobre a Apexy
            </h2>

            <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg2)] p-7 md:p-10 space-y-5 text-base md:text-lg leading-relaxed text-[var(--color-text)]">
              <p>
                <strong className="text-brand-primary">Apexy Performance</strong> é a plataforma brasileira de saúde, treino e nutrição que conecta pacientes a nutricionistas, personal trainers e médicos verificados (CRN/CREF/CRM ativos). A consulta acontece online via vídeo dentro do próprio app, com pagamento via PIX e plano alimentar/treino individualizado entregue na sequência.
              </p>
              <p>
                O diferencial técnico inclui registro de refeição por voz em português natural ({foodCountFmt} alimentos brasileiros catalogados), biblioteca de {exerciseCountFmt} exercícios em 3D, check-in diário visual com gráficos de evolução e um copiloto de IA disponível 24 horas para tirar dúvidas. Para profissionais, é o sistema operacional completo — agenda, prontuário, cobrança, marketing e CRM em uma única plataforma.
              </p>
              <p>
                A Apexy foi fundada em 2026, tem sede em São Bernardo do Campo (SP) e atende todo o território brasileiro. O modelo de negócio combina marketplace (comissão por transação entre paciente e profissional) com SaaS (assinatura para profissionais de saúde que usam a plataforma como ferramenta de trabalho).
              </p>
              <p className="text-sm text-[var(--color-muted)] pt-3 border-t border-[var(--color-border)]">
                <strong>Boilerplate curto (140 chars):</strong> Apexy Performance é a plataforma brasileira de saúde, treino e nutrição com nutricionistas, personal trainers e médicos verificados.
              </p>
            </div>
          </div>
        </section>

        {/* Founder */}
        <section className="px-6 md:px-12 py-16 md:py-20 border-t border-[var(--color-border)]">
          <div className="max-w-4xl mx-auto">
            <h2 className="font-syne text-2xl md:text-3xl font-extrabold tracking-tight mb-8 text-center">
              Founder
            </h2>

            <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg2)] p-7 md:p-10">
              <div className="flex flex-col md:flex-row gap-8 items-start">
                <div className="size-24 rounded-full bg-gradient-to-br from-brand-primary-soft-30 to-brand-primary-soft-10 flex items-center justify-center font-syne text-3xl font-extrabold text-brand-primary shrink-0">
                  JG
                </div>
                <div className="flex-1">
                  <h3 className="font-syne text-2xl font-extrabold mb-1">{FOUNDER.name}</h3>
                  <p className="text-sm text-brand-primary font-mono uppercase tracking-wider mb-4">
                    {FOUNDER.title}
                  </p>
                  <p className="text-base text-[var(--color-text)] leading-relaxed mb-4">
                    {FOUNDER.bio}
                  </p>
                  <div className="flex flex-wrap gap-3 text-sm">
                    <a
                      href={FOUNDER.linkedin}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center px-3 py-1.5 text-[var(--color-muted)] hover:text-brand-primary border border-[var(--color-border)] rounded-full transition-colors"
                    >
                      LinkedIn →
                    </a>
                    <a
                      href="mailto:imprensa@apexy.app?subject=Solicita%C3%A7%C3%A3o%20de%20entrevista%20-%20Joao%20Gutierrez"
                      className="inline-flex items-center px-3 py-1.5 text-[var(--color-muted)] hover:text-brand-primary border border-[var(--color-border)] rounded-full transition-colors"
                    >
                      Solicitar entrevista →
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Brand assets */}
        <section
          id="assets"
          className="px-6 md:px-12 py-16 md:py-20 border-t border-[var(--color-border)]"
        >
          <div className="max-w-5xl mx-auto">
            <h2 className="font-syne text-2xl md:text-3xl font-extrabold tracking-tight mb-3 text-center">
              Brand assets
            </h2>
            <p className="text-[var(--color-muted)] mb-10 text-center max-w-2xl mx-auto">
              Logos oficiais para uso editorial. Por favor mantenha as proporções originais — não distorça, não recolore, não adicione efeitos.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-14">
              {BRAND_ASSETS.map((asset) => (
                <a
                  key={asset.filename}
                  href={asset.href}
                  download={asset.filename}
                  className="block rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg2)] p-6 hover:border-brand-primary-soft-30 transition-colors group"
                >
                  <div className="flex items-start justify-between gap-4 mb-3">
                    <h3 className="font-syne text-base font-bold leading-tight">{asset.name}</h3>
                    <span className="font-mono text-xs text-brand-primary opacity-60 group-hover:opacity-100 shrink-0">
                      ↓ baixar
                    </span>
                  </div>
                  <p className="text-sm text-[var(--color-muted)] leading-relaxed">
                    {asset.description}
                  </p>
                </a>
              ))}
            </div>

            <h3 className="font-syne text-xl font-extrabold mb-6 text-center">
              Paleta de cores
            </h3>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {BRAND_COLORS.map((c) => (
                <div
                  key={c.hex}
                  className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg2)] p-5"
                >
                  <div className={`h-14 w-full rounded-lg ${c.swatch} mb-3`} />
                  <p className="font-syne text-sm font-bold leading-tight">{c.name}</p>
                  <p className="font-mono text-xs text-[var(--color-muted)] mt-0.5">{c.hex}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Imagens institucionais */}
        <section className="px-6 md:px-12 py-16 md:py-20 border-t border-[var(--color-border)]">
          <div className="max-w-5xl mx-auto">
            <h2 className="font-syne text-2xl md:text-3xl font-extrabold tracking-tight mb-3 text-center">
              Imagens institucionais
            </h2>
            <p className="text-[var(--color-muted)] mb-10 text-center max-w-2xl mx-auto">
              Imagens prontas para uso em matérias, posts e apresentações.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="rounded-2xl border border-[var(--color-border)] overflow-hidden bg-[var(--color-bg2)]">
                <div className="aspect-[16/9] relative bg-black">
                  <Image
                    src="/api/brand/gbp-cover"
                    alt="Apexy Performance - capa horizontal"
                    fill
                    className="object-contain"
                    unoptimized
                  />
                </div>
                <div className="p-5">
                  <p className="font-syne text-base font-bold mb-1">Cover horizontal</p>
                  <p className="text-sm text-[var(--color-muted)] mb-3">
                    1080×608, ideal para banners, hero de matérias, capas YouTube.
                  </p>
                  <a
                    href="/api/brand/gbp-cover"
                    download="apexy-cover-horizontal.png"
                    className="inline-flex items-center text-sm font-semibold text-brand-primary hover:underline"
                  >
                    Baixar PNG →
                  </a>
                </div>
              </div>

              <div className="rounded-2xl border border-[var(--color-border)] overflow-hidden bg-[var(--color-bg2)]">
                <div className="aspect-square relative bg-black">
                  <Image
                    src="/api/brand/ig-launch"
                    alt="Apexy Performance - card quadrado"
                    fill
                    className="object-contain"
                    unoptimized
                  />
                </div>
                <div className="p-5">
                  <p className="font-syne text-base font-bold mb-1">Card quadrado</p>
                  <p className="text-sm text-[var(--color-muted)] mb-3">
                    1080×1080, ideal para Instagram, LinkedIn, X/Twitter, redes verticais.
                  </p>
                  <a
                    href="/api/brand/ig-launch"
                    download="apexy-card-quadrado.png"
                    className="inline-flex items-center text-sm font-semibold text-brand-primary hover:underline"
                  >
                    Baixar PNG →
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Contato */}
        <section className="px-6 md:px-12 py-20 md:py-28 border-t border-[var(--color-border)] text-center">
          <div className="max-w-3xl mx-auto">
            <h2 className="font-syne text-3xl md:text-5xl font-extrabold tracking-tight mb-6 leading-tight">
              Vamos conversar
            </h2>
            <p className="text-lg text-[var(--color-muted)] mb-10 max-w-xl mx-auto">
              Para entrevistas, dados específicos, comentários sobre healthtech, telessaúde ou saúde digital brasileira, fale com a equipe.
            </p>
            <div className="flex flex-wrap gap-3 justify-center">
              <a
                href="mailto:imprensa@apexy.app?subject=Press%20-%20Apexy%20Performance"
                className="inline-flex items-center px-7 py-3.5 rounded-full bg-brand-primary text-[var(--color-on-primary)] font-semibold hover:opacity-90 transition"
              >
                imprensa@apexy.app
              </a>
              <a
                href={`https://wa.me/${SUPPORT.whatsapp}?text=${encodeURIComponent("Olá Apexy, sou jornalista e gostaria de falar com a equipe.")}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center px-6 py-3.5 rounded-full border border-[var(--color-border)] text-[var(--color-text)] hover:border-brand-primary-soft-30 transition"
              >
                WhatsApp imprensa
              </a>
            </div>
            <div className="mt-12 flex flex-wrap gap-4 justify-center text-sm">
              <a
                href={SOCIAL.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[var(--color-muted)] hover:text-brand-primary transition-colors"
              >
                Instagram ↗
              </a>
              <span className="text-[var(--color-faint)]">·</span>
              <a
                href={SOCIAL.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[var(--color-muted)] hover:text-brand-primary transition-colors"
              >
                LinkedIn ↗
              </a>
              <span className="text-[var(--color-faint)]">·</span>
              <a
                href={SOCIAL.tiktok}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[var(--color-muted)] hover:text-brand-primary transition-colors"
              >
                TikTok ↗
              </a>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}

