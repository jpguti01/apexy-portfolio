import type { Metadata } from "next";
import { SeoLanding } from "@/components/seo/seo-landing";
import { getPlatformStats, formatStat } from "@/lib/seo/platform-stats";
import { languageAlternatesFor } from "@/lib/seo/markets";

export const revalidate = 3600;

const TITLE = "App de Dieta — Apexy: Registre Refeições por Voz e Acompanhe com Nutricionista";
const DESCRIPTION =
  "App de dieta brasileiro com 10.000 alimentos (TACO + marcas BR), registro por voz e plano alimentar de nutricionista CRN no mesmo lugar.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: {
    canonical: "/app-de-dieta",
    languages: languageAlternatesFor("mealPlannerApp"),
  },
  openGraph: { title: TITLE, description: DESCRIPTION, url: "/app-de-dieta", type: "website" },
};

export default async function AppDeDietaPage() {
  const stats = await getPlatformStats();
  const foodCount = formatStat(stats.foodLibraryCount, "approximate");
  const foodCountFull = formatStat(stats.foodLibraryCount, "full");

  return (
    <SeoLanding
      url="/app-de-dieta"
      title={TITLE}
      description={DESCRIPTION}
      breadcrumbName="App de Dieta"
      eyebrow="App de dieta"
      h1="O app de dieta que fala português,"
      h1Highlight="entende você."
      subheadline={`${foodCountFull} alimentos brasileiros catalogados (TACO + marcas BR). Registre o que comeu falando — 'pão de queijo e café no café' e pronto. Plano alimentar de nutricionista de verdade, não algoritmo genérico.`}
      primaryCta={{ label: "Começar grátis", href: "/login" }}
      secondaryCta={{ label: "Conhecer profissionais", href: "/nutricionistas?especialidade=nutricionista" }}
      benefits={[
        {
          icon: "voice",
          title: "Log de refeição por voz",
          body: "Aperta o botão, fala 'comi 2 ovos mexidos e 1 fatia de pão' e a IA registra. Zero tap, zero busca chata.",
        },
        {
          icon: "checklist",
          title: `${foodCount} alimentos brasileiros`,
          body: "TACO completo + marcas nacionais (Vigor, Nestlé, Tirolez, Sadia, Aurora). Não é base americana traduzida.",
        },
        {
          icon: "verified",
          title: "Plano de nutricionista",
          body: "Não é dieta gerada por algoritmo. É plano alimentar de profissional CRN ativo, individualizado pra você.",
        },
        {
          icon: "progress",
          title: "Evolução visível",
          body: "Peso, composição corporal, fotos de evolução, streak de check-in. Sua jornada em gráficos honestos.",
        },
        {
          icon: "macros",
          title: "Macros calculados",
          body: "Proteína, carbo, gordura, calorias — calculados automaticamente. Bate com seu objetivo? Você vê na hora.",
        },
        {
          icon: "money",
          title: "Free, sem trapaça",
          body: "Versão Free do app é grátis pra sempre. Cobra só consulta com profissional, quando você quiser.",
        },
      ]}
      steps={[
        { number: 1, title: "Instalar grátis", body: "Apexy é PWA — instala pelo Chrome ou Safari sem App Store. iOS, Android, desktop." },
        { number: 2, title: "Cadastro rápido", body: "Email, objetivo (emagrecer/manter/ganhar), peso e altura. 60 segundos." },
        { number: 3, title: "Registrar refeições", body: "Por voz, foto ou busca. App reconhece e calcula macros." },
        { number: 4, title: "Acompanhar (opcional)", body: "Quiser plano de nutricionista? Busca um na Apexy, agenda consulta, recebe plano no mesmo app." },
      ]}
      socialProof={[
        { stat: foodCountFull, label: "Alimentos BR" },
        { stat: "TACO", label: "Tabela oficial" },
        { stat: "Voz", label: "PT-BR nativo" },
        { stat: "PWA", label: "Sem App Store" },
      ]}
      faq={[
        {
          question: "Qual o melhor app de dieta brasileiro?",
          answer:
            `Para usuários brasileiros, o app ideal precisa ter: tabela TACO completa, alimentos com marcas nacionais (Vigor, Sadia, Nestlé BR), interface em português, registro rápido e idealmente integração com profissional CRN. A Apexy cumpre os 4 requisitos: ${foodCountFull} alimentos BR, registro por voz em PT-BR, plano alimentar de nutricionista de verdade, app grátis pra começar.`,
        },
        {
          question: "App de dieta funciona pra emagrecer?",
          answer:
            "Sim — desde que você registre as refeições com honestidade. A função de log por voz da Apexy reduz a fricção do registro (segundos em vez de minutos), o que aumenta drasticamente a aderência. Mas pra resultado consistente em emagrecimento, recomendamos combinar app + nutricionista (a Apexy facilita conectar com um).",
        },
        {
          question: "Tem MyFitnessPal em português?",
          answer:
            "O MyFitnessPal tem versão em português mas usa base americana traduzida — alimentos brasileiros têm dados imprecisos. A Apexy nasceu brasileira, usa TACO oficial + marcas nacionais reais, e integra com nutricionistas CRN BR.",
        },
        {
          question: "O app é grátis mesmo?",
          answer:
            "Sim. Cadastro, log de refeições, treino guiado, check-in, evolução — tudo grátis pra paciente. A Apexy só cobra: (1) consultas com profissionais (preço definido por cada nutri, fica em torno de R$ 100-300), (2) plano Pro/Master pra nutricionistas que usam a plataforma como CRM.",
        },
        {
          question: "Posso usar sem nutricionista?",
          answer:
            "Sim, completamente. Você cadastra seu objetivo, app calcula metas calóricas/macro estimadas e você usa só pra tracking. Quando quiser plano individualizado, contrata um nutricionista pela própria Apexy.",
        },
        {
          question: "Funciona offline?",
          answer:
            "Parcialmente. Você pode registrar refeições offline (sincroniza quando volta online). Para conversar com IA e ver gráficos atualizados, precisa de conexão. Funcionalidade offline completa está no roadmap.",
        },
      ]}
      closingHeadline="Pare de traduzir alimento americano pra calorinha."
      closingCta={{ label: "Começar grátis agora", href: "/login" }}
    />
  );
}
