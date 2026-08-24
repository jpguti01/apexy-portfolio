import Link from "next/link";

export const metadata = {
  title: "Exclusão de dados — Apexy",
  description:
    "Instruções para solicitar exclusão de dados pessoais associados a uma conta Apexy, incluindo contas criadas com Facebook Login.",
};

export default function ExclusaoDeDadosPage() {
  return (
    <div className="min-h-screen bg-app-bg text-text-primary">
      <main className="mx-auto max-w-3xl px-6 py-12">
        <Link href="/legal/privacidade" className="text-sm text-text-muted hover:text-brand-primary">
          ← Voltar para Privacidade
        </Link>

        <h1 className="mt-6 font-syne text-3xl font-extrabold">Exclusão de dados</h1>
        <p className="mt-3 text-sm leading-relaxed text-text-muted">
          Esta página explica como excluir dados pessoais vinculados a uma conta Apexy,
          inclusive contas criadas com Google, LinkedIn ou Facebook Login.
        </p>

        <div className="mt-10 space-y-8 text-sm leading-relaxed">
          <Section title="Como solicitar a exclusão">
            <ol className="list-decimal space-y-2 pl-5">
              <li>Entre na sua conta Apexy.</li>
              <li>Acesse Conta ou Preferencias &gt; Privacidade.</li>
              <li>Escolha Excluir minha conta e confirme digitando EXCLUIR.</li>
            </ol>
          </Section>

          <Section title="Se você não consegue acessar a conta">
            Envie uma solicitação para{" "}
            <a href="mailto:privacidade@apexy.app" className="text-brand-primary underline">
              privacidade@apexy.app
            </a>{" "}
            usando o e-mail associado ao cadastro. Se a conta foi criada com Facebook Login,
            informe tambem que deseja remover os dados vinculados ao login do Facebook.
          </Section>

          <Section title="O que acontece depois">
            <ul className="list-disc space-y-2 pl-5">
              <li>A conta fica inacessível imediatamente.</li>
              <li>Dados pessoais de identificação, como nome, telefone, CPF e foto, são anonimizados.</li>
              <li>As sessões ativas são revogadas.</li>
              <li>Os dados remanescentes são removidos permanentemente em até 30 dias, salvo retenção exigida por lei.</li>
            </ul>
          </Section>

          <Section title="Contato do encarregado">
            Para dúvidas sobre privacidade, acesso, portabilidade ou exclusão de dados, fale com o
            encarregado de dados da Apexy em{" "}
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
