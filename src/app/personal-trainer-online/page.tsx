import type { Metadata } from "next";
import { SeoLanding } from "@/components/seo/seo-landing";
import { languageAlternatesFor } from "@/lib/seo/markets";

const TITLE = "Personal Trainer Online — Treino Guiado e Acompanhado pela Apexy";
const DESCRIPTION =
  "Personal trainer online verificado (CREF ativo). Treino guiado em 3D, registro de cargas, acompanhamento contínuo no app, pagamento via PIX.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: {
    canonical: "/personal-trainer-online",
    languages: languageAlternatesFor("personalTrainerOnline"),
  },
  openGraph: { title: TITLE, description: DESCRIPTION, url: "/personal-trainer-online", type: "website" },
};

export default function PersonalTrainerOnlinePage() {
  return (
    <SeoLanding
      url="/personal-trainer-online"
      title={TITLE}
      description={DESCRIPTION}
      breadcrumbName="Personal Trainer Online"
      eyebrow="Personal trainer online"
      h1="Personal trainer online,"
      h1Highlight="treino sério no seu ritmo."
      subheadline="Encontre personal trainers verificados (CREF ativo) que montam treino individual, acompanham sua execução e te respondem rápido. Treino guiado em 3D no app, sem ser cobaia de planilha genérica."
      primaryCta={{ label: "Buscar personal trainer", href: "/nutricionistas?especialidade=personal_trainer" }}
      secondaryCta={{ label: "Como funciona", href: "#como-funciona" }}
      benefits={[
        {
          icon: "target",
          title: "Treino individual",
          body: "Não é planilha vendida em PDF. É treino montado pra você, com ajuste contínuo conforme você evolui.",
        },
        {
          icon: "workout",
          title: "Execução guiada em 3D",
          body: "Cada exercício tem modelo 3D mostrando o movimento. Acabou a dúvida 'estou fazendo certo?'.",
        },
        {
          icon: "tracking",
          title: "Histórico de cargas",
          body: "Registre peso e repetições direto no app. PR detection automático. Seu personal vê sua evolução real.",
        },
        {
          icon: "verified",
          title: "CREF verificado",
          body: "Todo personal na Apexy tem registro ativo no conselho. Qualificação visível no perfil.",
        },
        {
          icon: "home",
          title: "Em casa, academia ou parque",
          body: "Filtre profissionais por equipamento disponível: corpo livre, halteres, academia completa, calistenia.",
        },
        {
          icon: "mobile",
          title: "Chat direto",
          body: "Dúvida sobre exercício? Manda mensagem direto pro seu personal. Ele responde sem WhatsApp pessoal.",
        },
      ]}
      steps={[
        { number: 1, title: "Buscar personal", body: "Filtre por especialidade (hipertrofia, emagrecimento, idoso, atleta), região e disponibilidade." },
        { number: 2, title: "Agendar consulta inicial", body: "Anamnese física: objetivos, histórico de lesão, equipamento disponível, frequência semanal." },
        { number: 3, title: "Receber treino no app", body: "Plano completo (A/B/C ou ABCDE) com vídeo/3D de cada exercício, séries, reps e descanso." },
        { number: 4, title: "Treinar + evoluir", body: "Marque cada série no app, dispare cronômetro de descanso, registre PR. Personal acompanha tudo." },
      ]}
      socialProof={[
        { stat: "100%", label: "CREF verificado" },
        { stat: "3D", label: "Em cada exercício" },
        { stat: "377+", label: "Exercícios catalogados" },
        { stat: "PR auto", label: "Detecção de recorde" },
      ]}
      faq={[
        {
          question: "Como funciona personal trainer online?",
          answer:
            "Você agenda uma consulta inicial por vídeo onde o personal entende seu objetivo, histórico de treino, equipamento disponível e disponibilidade de tempo. Em até 48h ele monta seu treino personalizado no app Apexy. Você treina sozinho seguindo o plano (com vídeo 3D de cada exercício) e o personal acompanha sua execução pelo registro de cargas, ajustando o treino conforme você evolui.",
        },
        {
          question: "Personal online funciona pra hipertrofia?",
          answer:
            "Sim. Para 90% das pessoas que treinam consistentemente, o que falta não é supervisão presencial — é programação inteligente, periodização e ajuste de carga. Tudo isso o personal online entrega com mais qualidade que personal de academia atendendo 8 alunos ao mesmo tempo.",
        },
        {
          question: "Quanto custa um personal trainer online?",
          answer:
            "Os preços variam: consulta inicial fica entre R$ 100 e R$ 250. Acompanhamento mensal (com revisão semanal/quinzenal do treino) varia de R$ 150 a R$ 400/mês. Cada personal define seu preço.",
        },
        {
          question: "Preciso ter academia?",
          answer:
            "Não. Você filtra personals por equipamento que você tem (corpo livre, halteres, academia completa) e recebe treino adequado. Tem personal especializado em treino em casa, calistenia, treino com banda elástica.",
        },
        {
          question: "Como sei que estou executando certo?",
          answer:
            "Cada exercício no app Apexy vem com modelo 3D mostrando o movimento, descrição técnica e dicas de execução. Além disso, você pode gravar vídeo curto do seu set e enviar pro personal revisar.",
        },
        {
          question: "Treino fica no app pra sempre?",
          answer:
            "Sim. Histórico completo de cargas, treinos, PRs e fotos de evolução ficam disponíveis enquanto você for usuário Apexy.",
        },
      ]}
      closingHeadline="Pare de seguir planilha genérica do Instagram."
      closingCta={{ label: "Encontrar personal trainer", href: "/nutricionistas?especialidade=personal_trainer" }}
    />
  );
}
