import type { Metadata } from "next";
import { SeoLanding } from "@/components/seo/seo-landing";
import { languageAlternatesFor } from "@/lib/seo/markets";

const TITLE = "Nutricionista Online — Consulta por Vídeo via Apexy";
const DESCRIPTION =
  "Nutricionistas verificados (CRN ativo) para consulta por vídeo. Plano alimentar no app, acompanhamento contínuo, pagamento via PIX. Sem WhatsApp.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: {
    canonical: "/nutricionista-online",
    languages: languageAlternatesFor("onlineNutritionist"),
  },
  openGraph: { title: TITLE, description: DESCRIPTION, url: "/nutricionista-online", type: "website" },
};

export default function NutricionistaOnlinePage() {
  return (
    <SeoLanding
      url="/nutricionista-online"
      title={TITLE}
      description={DESCRIPTION}
      breadcrumbName="Nutricionista Online"
      eyebrow="Nutricionista online"
      h1="Consulta com nutricionista online,"
      h1Highlight="sem complicação."
      subheadline="Encontre nutricionistas verificados (CRN ativo) para consulta por vídeo. Plano alimentar individualizado, acompanhamento via app, pagamento via PIX. Em menos de 2 minutos sua consulta está confirmada."
      primaryCta={{ label: "Buscar nutricionista agora", href: "/nutricionistas?especialidade=nutricionista" }}
      secondaryCta={{ label: "Como funciona", href: "#como-funciona" }}
      benefits={[
        {
          icon: "verified",
          title: "Profissionais verificados",
          body: "Todo nutricionista na Apexy tem CRN validado no conselho. Avaliações reais de pacientes que fizeram consulta.",
        },
        {
          icon: "video",
          title: "Consulta por vídeo",
          body: "Sem deslocamento, sem sala de espera. Conecte direto do seu computador ou celular.",
        },
        {
          icon: "meal-plan",
          title: "Plano alimentar no app",
          body: "Receba seu plano direto no app Apexy. Refeições, horários, substituições — sempre à mão.",
        },
        {
          icon: "voice",
          title: "Log de refeição por voz",
          body: "Fala 'comi 2 ovos no café' e a IA registra. Seu nutri vê o que você está comendo de verdade.",
        },
        {
          icon: "payment",
          title: "Pagamento via PIX",
          body: "Confirmação instantânea. Sem cartão, sem boleto, sem cobrança recorrente surpresa.",
        },
        {
          icon: "progress",
          title: "Acompanhamento contínuo",
          body: "Check-in diário (peso, sono, treino, humor) compartilhado com seu nutri. Evolução visível em gráficos.",
        },
      ]}
      steps={[
        { number: 1, title: "Buscar", body: "Filtre por especialidade, cidade ou objetivo. Veja perfis completos, preços e avaliações reais." },
        { number: 2, title: "Escolher horário", body: "Disponibilidade em tempo real. Escolha um slot e reserve." },
        { number: 3, title: "Pagar via PIX", body: "Confirmação imediata. Receba os detalhes da consulta no app." },
        { number: 4, title: "Atender + acompanhar", body: "Consulta por vídeo. Seu plano alimentar e check-in ficam no app pra sempre." },
      ]}
      socialProof={[
        { stat: "100%", label: "CRN verificado" },
        { stat: "<2min", label: "Pra agendar" },
        { stat: "10k+", label: "Alimentos catalogados" },
        { stat: "PIX", label: "Pagamento instantâneo" },
      ]}
      faq={[
        {
          question: "Como funciona a consulta com nutricionista online?",
          answer:
            "Você busca um profissional em apexy.app/nutricionistas, escolhe horário disponível, paga via PIX e recebe o link da videochamada no app. A consulta acontece pela própria Apexy ou pela ferramenta preferida do profissional (Google Meet/Zoom). Após a consulta, seu plano alimentar fica disponível no app.",
        },
        {
          question: "Consulta com nutricionista online vale a pena?",
          answer:
            "Sim — para a maioria das demandas (emagrecimento, hipertrofia, reeducação alimentar, alimentação esportiva), a consulta online tem o mesmo resultado da presencial e economiza tempo de deslocamento. Casos que exigem bioimpedância presencial ou exame físico específico podem precisar de visita presencial complementar.",
        },
        {
          question: "Quanto custa uma consulta com nutricionista online?",
          answer:
            "Os preços variam por profissional (cada nutri define o seu) e ficam entre R$ 80 e R$ 350 na primeira consulta. Você vê o preço antes de agendar — sem surpresa.",
        },
        {
          question: "O nutricionista é registrado no CRN?",
          answer:
            "Sim. Todo profissional listado na Apexy passa por verificação de CRN ativo no conselho regional. O número do CRN fica visível no perfil público.",
        },
        {
          question: "Preciso ir ao consultório alguma vez?",
          answer:
            "Não obrigatoriamente. Toda a jornada (anamnese, plano alimentar, retornos, ajustes) pode ser 100% online. Alguns profissionais oferecem consulta presencial como opção — você escolhe.",
        },
        {
          question: "E se eu não gostar do profissional?",
          answer:
            "Você pode trocar de nutricionista a qualquer momento. Cada consulta é independente. Avaliações públicas ajudam outros pacientes a escolher.",
        },
        {
          question: "A Apexy substitui o nutricionista por IA?",
          answer:
            "Não. A IA da Apexy (Apex) é copiloto — registra refeições por voz, tira dúvidas rápidas, monta sugestões. Mas plano alimentar, anamnese clínica e acompanhamento contínuo é trabalho humano de profissional registrado. A IA potencializa o nutri, não substitui.",
        },
      ]}
      closingHeadline="Sua próxima consulta está a 2 minutos de distância."
      closingCta={{ label: "Buscar nutricionista online", href: "/nutricionistas?especialidade=nutricionista" }}
    />
  );
}
