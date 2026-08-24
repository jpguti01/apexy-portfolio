import type { Metadata } from "next";
import { SeoLanding } from "@/components/seo/seo-landing";
import { getPlatformStats, formatStat } from "@/lib/seo/platform-stats";
import { languageAlternatesFor } from "@/lib/seo/markets";

export const revalidate = 3600;

const TITLE = "App de Treino — Apexy: Treino Guiado em 3D com Personal Trainer Online";
const DESCRIPTION =
  "App de treino com 377 exercícios em 3D, registro de cargas, PR automático e personal trainer CREF integrado. Academia, casa ou ar livre. Grátis.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: {
    canonical: "/app-de-treino",
    languages: languageAlternatesFor("workoutApp"),
  },
  openGraph: { title: TITLE, description: DESCRIPTION, url: "/app-de-treino", type: "website" },
};

export default async function AppDeTreinoPage() {
  const stats = await getPlatformStats();
  const exerciseCount = formatStat(stats.exerciseCount, "approximate");
  const exerciseCountFull = formatStat(stats.exerciseCount, "full");

  return (
    <SeoLanding
      url="/app-de-treino"
      title={TITLE}
      description={DESCRIPTION}
      breadcrumbName="App de Treino"
      eyebrow="App de treino"
      h1="App de treino com personal de verdade,"
      h1Highlight="treino sério no bolso."
      subheadline={`${exerciseCountFull} exercícios catalogados com modelo 3D, vídeo de execução e dicas técnicas. Registre cargas, dispare timer de descanso, detecte PR automático. Plus: personal trainer CREF integrado quando você quiser.`}
      primaryCta={{ label: "Começar grátis", href: "/login" }}
      secondaryCta={{ label: "Conhecer personal trainers", href: "/nutricionistas?especialidade=personal_trainer" }}
      benefits={[
        {
          icon: "workout",
          title: `${exerciseCount} exercícios em 3D`,
          body: "Modelo 3D rotacionável + vídeo de execução + heatmap muscular. Acabou a dúvida de qual músculo estava trabalhando.",
        },
        {
          icon: "tracking",
          title: "Registro de cargas + PR",
          body: "Marca peso, reps, RPE direto na tela durante a série. Detecção automática de recorde pessoal.",
        },
        {
          icon: "progress",
          title: "Timer de descanso auto",
          body: "Termina o set, timer dispara sozinho. Sem precisar parar pra cronometrar no relógio.",
        },
        {
          icon: "home",
          title: "Casa, academia ou parque",
          body: "Filtra exercícios por equipamento disponível: corpo livre, halteres, banda, kettlebell, academia full.",
        },
        {
          icon: "verified",
          title: "Personal CREF (opcional)",
          body: "Quer treino individual? Contrata personal pela Apexy. Ele monta plano completo dentro do mesmo app.",
        },
        {
          icon: "progress",
          title: "Histórico estilo Strava",
          body: "Share card visual estilo Strava-for-gym. Streak, volume semanal, evolução de cargas — tudo em um swipe.",
        },
      ]}
      steps={[
        { number: 1, title: "Instalar grátis", body: "PWA — instala pelo navegador. iPhone, Android, desktop. Sem App Store." },
        { number: 2, title: "Escolher um plano", body: "Use plano starter (corpo livre, halteres ou academia) ou contrate personal pra plano individual." },
        { number: 3, title: "Executar treino", body: "Tela mobile-first: 3D do exercício no topo, log de carga embaixo, timer auto entre séries." },
        { number: 4, title: "Acompanhar evolução", body: "PR detection, histórico de cargas, share card pra Instagram. Treino virou hábito." },
      ]}
      socialProof={[
        { stat: exerciseCountFull, label: "Exercícios" },
        { stat: "3D", label: "Em cada um" },
        { stat: "Auto", label: "PR detection" },
        { stat: "PWA", label: "Sem App Store" },
      ]}
      faq={[
        {
          question: "Qual o melhor app de treino?",
          answer:
            `Depende do seu objetivo. Para quem quer treino individualizado com supervisão técnica, o ideal é um app que combine biblioteca rica de exercícios + registro de cargas + personal trainer real. A Apexy faz os três: ${exerciseCountFull} exercícios em 3D, registro/PR automático e personal CREF integrado quando você quiser.`,
        },
        {
          question: "App de treino funciona pra hipertrofia?",
          answer:
            "Sim, principalmente para iniciante/intermediário com programação adequada. O fator decisivo é progressão de carga consistente — que o app facilita com PR detection e histórico visual. Para nível avançado, contratar personal (pela própria Apexy) para periodização individualizada acelera resultados.",
        },
        {
          question: "Posso treinar em casa?",
          answer:
            "Sim. Filtra exercícios por equipamento disponível: corpo livre, halteres, banda elástica, kettlebell. Planos starter de casa estão disponíveis grátis. Para plano individualizado de casa, contrata personal especializado em treino home.",
        },
        {
          question: "Tem timer de descanso?",
          answer:
            "Sim, com disparo automático ao finalizar uma série. Você define o tempo padrão por exercício (60s/90s/180s) e o app dispara sozinho — você não precisa abrir o cronômetro.",
        },
        {
          question: "Funciona pra musculação e calistenia?",
          answer:
            `Sim. A biblioteca tem ${exerciseCountFull} exercícios cobrindo musculação tradicional, calistenia, funcional, mobilidade, cardio e estabilidade. Filtros por movement pattern (puxar/empurrar/agachar/extensão de quadril) ajudam montar treino balanceado.`,
        },
        {
          question: "Quanto custa?",
          answer:
            "App grátis pra paciente — incluindo planos starter, biblioteca 3D, registro de cargas, PR detection, share card. Pago apenas: (1) personal trainer (R$ 150-400/mês conforme acompanhamento) ou (2) plano Pro/Master pra trainer que quer usar a plataforma como CRM.",
        },
      ]}
      closingHeadline="Treino sério merece app sério."
      closingCta={{ label: "Começar agora — é grátis", href: "/login" }}
    />
  );
}
