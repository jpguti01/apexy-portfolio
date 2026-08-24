import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getHomePathForRole, isValidRole } from "@/lib/auth/rbac";
import { Landing } from "@/components/landing/landing";
import { JsonLd } from "@/components/seo/json-ld";
import { FaqBlock } from "@/components/seo/faq-block";
import { webPageSchema, schemaGraph } from "@/lib/seo/json-ld";
import { languageAlternatesFor } from "@/lib/seo/markets";

const LANDING_TITLE = "Apexy Performance · O sistema operacional dos profissionais de saúde";
const LANDING_DESC =
  "Apexy automatiza cobranças, lembretes, conteúdo e marketplace pra nutricionistas, personal trainers e médicos. Você atende. Nós cuidamos do resto.";

export const metadata: Metadata = {
  title: LANDING_TITLE,
  description: LANDING_DESC,
  alternates: {
    canonical: "/",
    languages: languageAlternatesFor("home"),
  },
  openGraph: {
    title: LANDING_TITLE,
    description:
      "Atenda mais. Trabalhe menos. Cobranças via PIX, marketplace inverso e copiloto IA — em um único sistema.",
    url: "/",
    type: "website",
  },
};

const LANDING_FAQ = [
  {
    question: "O que é a Apexy?",
    answer:
      "Apexy é uma plataforma de saúde, treino e nutrição que conecta pacientes a profissionais verificados (nutricionistas, personal trainers, médicos) e oferece um app completo com plano alimentar, treino guiado em 3D, check-in diário, evolução corporal e IA copiloto. Para profissionais, é o sistema operacional que automatiza cobranças via PIX, agenda, prontuário e marketing.",
  },
  {
    question: "Quanto custa usar a Apexy?",
    answer:
      "Para pacientes, o app é gratuito — você paga apenas as consultas dos profissionais que escolher (cobrança via PIX direto pelo Apexy). Para profissionais, há plano Free (com TACO), Pro (R$79/mês, marcas brasileiras + recursos premium) e Master (R$199/mês, todos os recursos + comissão reduzida no marketplace).",
  },
  {
    question: "Como funciona o agendamento com nutricionista pela Apexy?",
    answer:
      "Você busca por especialidade, cidade ou nome em apexy.app/nutricionistas, escolhe um profissional verificado, vê disponibilidade real em tempo real, escolhe horário e paga via PIX. Em menos de 2 minutos sua consulta está confirmada — sem WhatsApp, sem fila de espera.",
  },
  {
    question: "A Apexy substitui meu nutricionista?",
    answer:
      "Não. A IA da Apexy (Apex) é copiloto — ela registra refeições por voz, tira dúvidas rápidas, monta sugestões. Mas plano alimentar individualizado, anamnese clínica e acompanhamento contínuo é trabalho humano de profissional registrado (CRN/CRM/CREF). A plataforma conecta você ao profissional certo.",
  },
  {
    question: "Posso usar a Apexy se já tenho nutricionista?",
    answer:
      "Sim. Se seu nutricionista usa Apexy, ele te convida e você ganha o app completo com o plano dele dentro. Se não usa, você pode usar a Apexy só como app de tracking (refeições por voz, treino guiado, check-in, evolução) ou trocar para um profissional Apexy quando quiser.",
  },
  {
    question: "Os profissionais são verificados?",
    answer:
      "Sim. Todo profissional na Apexy passa por verificação de CRN/CRM/CREF ativo no conselho. Avaliações são apenas de pacientes que realmente tiveram consulta na plataforma (não fake review). Selo de confiança visível em cada perfil.",
  },
  {
    question: "O app funciona no iPhone e Android?",
    answer:
      "Sim. Apexy é um PWA (Progressive Web App) — você instala direto pelo navegador (Chrome/Safari), sem precisar de App Store. Funciona em iOS, Android, iPad e desktop com mesma experiência.",
  },
  {
    question: "Meus dados estão seguros? E a LGPD?",
    answer:
      "Sim. Dados criptografados em trânsito e em repouso, RLS (Row-Level Security) no banco garantindo que só você e seu profissional veem seus dados. Conformidade total com a LGPD: você pode exportar seus dados ou revogar consentimento e excluir a conta em apexy.app/configuracoes/privacidade.",
  },
];

/**
 * `/` serve dois publicos:
 *  - Anonimo → renderiza a landing publica (vendendo o produto)
 *  - Autenticado com profile valido → redireciona pra home do role
 *
 * O proxy ja deixa anon passar pra `/` (excecao da regra geral); aqui
 * fazemos o despacho final. Fluxos quebrados (autenticado sem profile,
 * profile com role invalido) caem na landing tambem — eh a tela mais
 * segura pra mostrar e nao gera redirect-loop.
 */
export default async function RootPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("user_id", user.id)
      .maybeSingle();

    if (profile && isValidRole(profile.role)) {
      redirect(getHomePathForRole(profile.role));
    }
  }

  return (
    <div data-design="2.0" className="apexy-landing-shell min-h-screen bg-app-bg text-text-primary font-body antialiased">
      <div className="apexy-landing-backdrop" aria-hidden="true" />
      <JsonLd
        data={schemaGraph([
          webPageSchema({
            title: LANDING_TITLE,
            description: LANDING_DESC,
            url: "/",
          }),
        ])}
      />
      <Landing />
      <FaqBlock
          title="Perguntas frequentes"
          subtitle="Tudo que você precisa saber antes de começar."
          items={LANDING_FAQ}
        />
      </div>
  );
}
