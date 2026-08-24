import Link from "next/link";

const TERMS_LAST_UPDATED = "2026-06-25";
const TERMS_VERSION = "v1.0";

function formatDate(iso: string): string {
  return new Date(iso + "T12:00:00").toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

export const metadata = {
  title: "Termos de Serviço — Apexy",
  description:
    "Termos de Serviço da Apexy para pacientes, especialistas e usuários que acessam a plataforma.",
};

export default function TermosDeServicoPage() {
  return (
    <div className="min-h-screen bg-app-bg text-text-primary">
      <main className="mx-auto max-w-3xl px-6 py-12">
        <Link href="/legal/privacidade" className="text-sm text-text-muted hover:text-brand-primary">
          ← Privacidade
        </Link>

        <h1 className="mt-6 font-syne text-3xl font-extrabold">Termos de Serviço</h1>
        <p className="mt-2 text-sm text-text-muted">
          Última atualização: {formatDate(TERMS_LAST_UPDATED)} ({TERMS_VERSION})
        </p>

        <div className="mt-10 space-y-8 text-sm leading-relaxed">
          <Section title="1. Aceitação dos termos">
            Ao criar uma conta, acessar ou usar a Apexy, você concorda com estes Termos de
            Serviço e com a nossa{" "}
            <Link href="/legal/privacidade" className="text-brand-primary underline">
              Política de Privacidade
            </Link>
            . Se você não concordar, não use a plataforma.
          </Section>

          <Section title="2. O que é a Apexy">
            A Apexy é uma plataforma de saúde, nutrição, treino e performance que conecta
            usuários a especialistas e oferece ferramentas digitais para acompanhamento,
            organização de planos, agendamentos, conteúdo e suporte por IA.
          </Section>

          <Section title="3. Contas e autenticação">
            Você pode criar conta com e-mail e senha ou por provedores sociais como Google,
            LinkedIn e Facebook. Você é responsável por manter seus dados corretos e por
            proteger o acesso à sua conta. Podemos bloquear ou encerrar contas usadas para
            fraude, abuso, violação legal ou descumprimento destes termos.
          </Section>

          <Section title="4. Pacientes e usuários finais">
            A Apexy não substitui consulta médica, nutricional, psicológica, fisioterapêutica
            ou avaliação presencial quando necessária. Informações, planos e recursos digitais
            servem para apoiar sua jornada, mas decisões de saúde devem ser tomadas com
            profissionais habilitados.
          </Section>

          <Section title="5. Especialistas">
            Especialistas podem iniciar o cadastro sem informar credencial profissional, mas a
            Apexy pode exigir comprovação válida antes de liberar ou ampliar atendimento,
            marketplace, prescrição, cobrança ou outras funcionalidades. A partir do limite
            operacional comunicado na plataforma, credenciais compatíveis com a área de atuação
            passam a ser obrigatórias.
          </Section>

          <Section title="6. Condutas proibidas">
            Você não pode usar a Apexy para publicar informação falsa, praticar discriminação,
            assédio, fraude, violar direitos de terceiros, burlar segurança, acessar dados sem
            autorização, automatizar abuso ou oferecer serviços profissionais sem capacidade
            legal para isso.
          </Section>

          <Section title="7. Conteúdo, planos e prescrições">
            Conteúdos criados por especialistas permanecem de responsabilidade de quem os
            criou. Ao inserir conteúdo na Apexy, você declara ter direito de usá-lo e autoriza
            a plataforma a processá-lo apenas para prestar o serviço, exibir, armazenar,
            transmitir e melhorar a experiência do usuário.
          </Section>

          <Section title="8. Pagamentos, planos e cancelamentos">
            Serviços pagos, assinaturas, consultas, comissões e benefícios podem seguir regras
            específicas mostradas no momento da contratação. Cancelamentos e reembolsos seguem
            as condições exibidas no checkout, na área de conta e na legislação aplicável.
          </Section>

          <Section title="9. Privacidade e exclusão de dados">
            O tratamento de dados pessoais segue a{" "}
            <Link href="/legal/privacidade" className="text-brand-primary underline">
              Política de Privacidade
            </Link>
            . Você pode solicitar exclusão conforme as{" "}
            <Link href="/legal/exclusao-de-dados" className="text-brand-primary underline">
              instruções de exclusão de dados
            </Link>
            .
          </Section>

          <Section title="10. Disponibilidade e mudanças">
            Buscamos manter a Apexy disponível e segura, mas funcionalidades podem mudar,
            ser suspensas ou ficar indisponíveis por manutenção, incidentes, integrações de
            terceiros ou evolução do produto.
          </Section>

          <Section title="11. Limitação de responsabilidade">
            Na máxima extensão permitida por lei, a Apexy não se responsabiliza por decisões
            tomadas fora da plataforma, informações incorretas fornecidas por usuários,
            condutas de terceiros, indisponibilidades externas ou danos indiretos.
          </Section>

          <Section title="12. Alterações destes termos">
            Podemos atualizar estes termos para refletir mudanças no produto, obrigações legais
            ou melhorias operacionais. A versão e a data de atualização aparecem no topo desta
            página. Mudanças relevantes poderão ser comunicadas por e-mail ou dentro do app.
          </Section>

          <Section title="13. Contato">
            Para dúvidas sobre estes Termos de Serviço, privacidade ou uso da plataforma, fale
            conosco em{" "}
            <a href="mailto:privacidade@apexy.app" className="text-brand-primary underline">
              privacidade@apexy.app
            </a>
            .
          </Section>
        </div>
      </main>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mb-2 font-syne text-lg font-bold text-text-primary">{title}</h2>
      <div className="text-text-muted">{children}</div>
    </section>
  );
}
