import type { Metadata } from "next";
import { SeoLanding } from "@/components/seo/seo-landing";

const TITLE = "Nutricionista para Emagrecimento — Plano Individual via Apexy";
const DESCRIPTION =
  "Nutricionistas CRN especializados em emagrecimento saudável. Plano individual, acompanhamento contínuo no app, sem dieta da moda.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/nutricionista-emagrecimento" },
  openGraph: { title: TITLE, description: DESCRIPTION, url: "/nutricionista-emagrecimento", type: "website" },
};

export default function NutricionistaEmagrecimentoPage() {
  return (
    <SeoLanding
      url="/nutricionista-emagrecimento"
      title={TITLE}
      description={DESCRIPTION}
      breadcrumbName="Nutricionista para Emagrecimento"
      eyebrow="Emagrecimento saudável"
      h1="Emagrecer de verdade,"
      h1Highlight="sem dieta da moda."
      subheadline="Encontre nutricionistas verificados especializados em emagrecimento. Plano alimentar individual baseado no SEU corpo, SEU rotina e SEUS gostos. Acompanhamento contínuo no app — não folha solta de dieta que você esquece em 3 dias."
      primaryCta={{ label: "Encontrar nutricionista", href: "/nutricionistas?especialidade=nutricionista" }}
      secondaryCta={{ label: "Como funciona", href: "#como-funciona" }}
      benefits={[
        {
          icon: "target",
          title: "Plano individualizado",
          body: "Não é dieta copy-paste. É plano feito no seu metabolismo, sua rotina, seus gostos — pra você conseguir manter.",
        },
        {
          icon: "tracking",
          title: "Déficit calórico sustentável",
          body: "Emagrecimento real vem de déficit consistente, não de detox milagroso. Seu nutri calcula o déficit que você consegue manter.",
        },
        {
          icon: "macros",
          title: "Sem proibições absurdas",
          body: "Brigadeiro de aniversário, pizza de sábado, café com leite condensado — tudo cabe no plano. Equilíbrio, não punição.",
        },
        {
          icon: "progress",
          title: "Composição corporal",
          body: "Peso é só uma métrica. Seu nutri acompanha peso + percentual de gordura + massa muscular + medidas. Foco no que importa.",
        },
        {
          icon: "checklist",
          title: "Ajuste contínuo",
          body: "Platô é normal. Seu nutri ajusta o plano conforme você evolui — não é entregar PDF e desaparecer.",
        },
        {
          icon: "workout",
          title: "Treino integrado",
          body: "Emagrecer + manter massa muscular = nutrição + treino. Apexy integra personal trainer no mesmo app, se quiser.",
        },
      ]}
      steps={[
        { number: 1, title: "Anamnese", body: "Consulta inicial: histórico, rotina, exames, restrições, padrão de fome, tentativas anteriores." },
        { number: 2, title: "Plano alimentar", body: "Em 48h você recebe plano individual no app: refeições, horários, opções de substituição." },
        { number: 3, title: "Check-in diário", body: "Peso semanal, fotos quinzenais, registro de refeição por voz. Tudo no app, leva 30s/dia." },
        { number: 4, title: "Ajuste mensal", body: "Retorno mensal pra revisar evolução, ajustar plano, resolver obstáculos. Você não está sozinho." },
      ]}
      socialProof={[
        { stat: "100%", label: "CRN verificado" },
        { stat: "Real", label: "Sem dieta milagre" },
        { stat: "30s/dia", label: "Check-in" },
        { stat: "Mensal", label: "Ajuste de plano" },
      ]}
      faq={[
        {
          question: "Qual o melhor nutricionista para emagrecimento?",
          answer:
            "O melhor é aquele que: (1) tem CRN ativo e abordagem baseada em evidência (não dieta da moda), (2) faz anamnese profunda antes de prescrever, (3) ajusta o plano conforme você evolui em vez de entregar PDF e sumir, (4) trabalha com déficit sustentável (não corte agressivo). Na Apexy você filtra nutricionistas por especialidade 'emagrecimento' e lê avaliações de pacientes reais antes de escolher.",
        },
        {
          question: "Em quanto tempo vou emagrecer?",
          answer:
            "Perda saudável de gordura é em torno de 0,5 a 1% do peso por semana. Para alguém com 80kg, isso significa 400g a 800g/semana — ou 2-3kg/mês de gordura real (não líquido). Dietas milagrosas que prometem 10kg em 30 dias geralmente são água + glicogênio, e o peso volta. Emagrecimento real e sustentável leva 4-12 meses.",
        },
        {
          question: "Preciso fazer dieta restritiva?",
          answer:
            "Não. Estudos mostram consistentemente que dietas que permitem flexibilidade (incluindo o brigadeiro do aniversário ou a pizza de sábado dentro de um plano organizado) têm muito mais aderência a longo prazo que dietas com proibições absolutas. Seu nutri Apexy vai construir um plano que cabe na sua vida.",
        },
        {
          question: "Quanto custa nutricionista para emagrecimento?",
          answer:
            "Consulta inicial varia entre R$ 100 e R$ 350 dependendo da experiência do profissional. Retornos ficam entre R$ 80 e R$ 200. Alguns nutris oferecem pacote mensal (consulta + chat contínuo) por R$ 200-500/mês. Você vê todos os preços antes de agendar.",
        },
        {
          question: "Posso emagrecer só com o app, sem nutricionista?",
          answer:
            "Para perda inicial pequena (3-5kg), o app sozinho pode funcionar — você registra refeições, vê macros, mantém déficit. Para emagrecimento maior, manutenção a longo prazo, ou se tiver condições clínicas (resistência à insulina, hipotireoidismo, distúrbio alimentar), nutricionista é essencial. Apexy facilita combinar os dois.",
        },
        {
          question: "E se eu já fiz outras dietas e voltei a engordar?",
          answer:
            "Efeito sanfona é o padrão — não sua falha. Dietas restritivas que cortam grupos alimentares ou geram déficit agressivo são insustentáveis biologicamente. Um nutricionista bom vai entender por que as tentativas anteriores falharam e construir um plano focado em hábito de longo prazo, não em meta de 30 dias.",
        },
        {
          question: "Tem como saber se o nutri é bom antes de agendar?",
          answer:
            "Sim. Na Apexy você vê: tempo de experiência, especialidades, abordagem (publicada pelo próprio nutri), preço, avaliações de pacientes que realmente fizeram consulta (verificadas) e portfolio de transformações (quando o nutri opta por mostrar).",
        },
      ]}
      closingHeadline="Sua próxima tentativa de emagrecimento pode ser a definitiva."
      closingCta={{ label: "Encontrar nutricionista agora", href: "/nutricionistas?especialidade=nutricionista" }}
    />
  );
}
