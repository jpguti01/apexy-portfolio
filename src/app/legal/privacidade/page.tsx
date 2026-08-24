import Link from "next/link";
import { AnalyticsConsentSettings } from "@/components/privacy/analytics-consent-settings";

/**
 * Versão da política. Incrementar (data + version) em cada mudança relevante.
 * Mudanças relevantes triggeram aviso opt-in pra usuário existente (futuro).
 */
const POLICY_LAST_UPDATED = "2026-06-29";
const POLICY_VERSION = "v1.2";

function formatDate(iso: string): string {
  return new Date(iso + "T12:00:00").toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

export const metadata = {
  title: "Política de Privacidade — Apexy",
  description:
    "Como a Apexy trata seus dados pessoais nos termos da Lei Geral de Proteção de Dados (LGPD).",
};

export default function PoliticaPrivacidadePage() {
  return (
    <div className="min-h-screen bg-app-bg text-text-primary">
      <div className="mx-auto max-w-3xl px-6 py-12">
        <Link href="/conta" className="text-sm text-text-muted hover:text-brand-primary">
          ← Voltar
        </Link>

        <h1 className="mt-6 font-syne text-3xl font-extrabold">Política de Privacidade</h1>
        <p className="mt-2 text-sm text-text-muted">
          Última atualização: {formatDate(POLICY_LAST_UPDATED)} ({POLICY_VERSION}) · Conformidade com a Lei nº 13.709/2018 (LGPD)
        </p>

        <div className="mt-10 space-y-8 text-sm leading-relaxed">
          <Section title="1. Quem somos">
            A Apexy (&quot;nós&quot;) é uma plataforma de saúde, treino e nutrição. Conectamos pacientes a
            profissionais (nutricionistas, personal trainers, médicos) e oferecemos ferramentas de
            acompanhamento por IA. Esta política explica como coletamos, usamos e protegemos seus
            dados pessoais.
          </Section>

          <Section title="2. Dados que coletamos">
            <ul className="list-disc pl-5 space-y-1.5">
              <li><strong>Cadastro:</strong> nome completo, e-mail, telefone, CPF, data de nascimento.</li>
              <li><strong>Saúde:</strong> peso, altura, objetivos, histórico de check-ins, plano nutricional, plano de treino, composição corporal.</li>
              <li><strong>Pagamentos:</strong> dados processados pela AbacatePay (PIX). Não armazenamos número de cartão.</li>
              <li><strong>Conversas:</strong> histórico de chat com a IA Apex e mensagens trocadas com profissionais via WhatsApp.</li>
              <li><strong>Uso:</strong> logs de acesso, dispositivo, IP, eventos de tela.</li>
            </ul>
          </Section>

          <Section title="3. Finalidades">
            <ul className="list-disc pl-5 space-y-1.5">
              <li>Prestação do serviço (planos, agendamentos, chat IA).</li>
              <li>Cobrança e prevenção de fraude (1 CPF = 1 conta).</li>
              <li>Melhoria da experiência (telemetria agregada).</li>
              <li>Cumprimento de obrigações legais e regulatórias.</li>
            </ul>
          </Section>

          <Section title="4. Base legal (LGPD art. 7º)">
            Tratamos seus dados com base em <strong>execução de contrato</strong> (uso da plataforma),
            <strong> consentimento</strong> (comunicações opcionais por e-mail/WhatsApp) e
            <strong> legítimo interesse</strong> (prevenção de fraude, segurança).
          </Section>

          <Section title="5. Compartilhamento">
            Compartilhamos apenas os dados necessários com profissionais vinculados ao seu cuidado;
            Supabase e Vercel (infraestrutura); AbacatePay e Paddle (pagamentos); Anthropic e OpenAI
            (recursos de IA); Resend (e-mail); e Evolution API (WhatsApp). Google Analytics e Meta Pixel
            só recebem eventos depois do seu consentimento opcional. Não vendemos dados pessoais.
          </Section>

          <Section title="6. Seus direitos (LGPD art. 18)">
            Você pode, a qualquer momento, exercer os seguintes direitos:
            <ul className="list-disc pl-5 space-y-1.5 mt-2">
              <li><strong>Acesso e portabilidade:</strong> baixar todos os seus dados em formato JSON pela tela <Link href="/conta" className="text-brand-primary underline">Conta &gt; Privacidade &gt; Exportar meus dados</Link>.</li>
              <li><strong>Correção:</strong> editar nome, telefone e dados pessoais em <Link href="/conta" className="text-brand-primary underline">Conta</Link>.</li>
              <li><strong>Exclusão:</strong> solicitar a exclusão da conta na mesma tela ou consultar as <Link href="/legal/exclusao-de-dados" className="text-brand-primary underline">instruções de exclusão de dados</Link>. Aplicamos soft delete com janela de 30 dias para reversão; depois removemos permanentemente.</li>
              <li><strong>Revogação de consentimento:</strong> desligar comunicações em Conta &gt; Notificações.</li>
              <li><strong>Reclamação:</strong> à Autoridade Nacional de Proteção de Dados (ANPD).</li>
            </ul>
          </Section>

          <Section title="7. Cookies e armazenamento local">
            Usamos os seguintes mecanismos no navegador:
            <ul className="list-disc pl-5 space-y-1.5 mt-2">
              <li><strong>Cookies de sessão (Supabase Auth):</strong> mantém você logado de forma segura. Sem esse cookie, não é possível usar o app autenticado.</li>
              <li><strong>Cookie <code>apex.locale</code>:</strong> guarda seu idioma preferido entre os seis idiomas suportados (português, inglês, espanhol, francês, alemão e chinês simplificado). Validade: 1 ano.</li>
              <li><strong>localStorage:</strong> guarda preferências de notificação (push, e-mail, WhatsApp), feedback tátil e cache da última conversa com o Apex IA. Não contém dados de identificação.</li>
              <li><strong>Vercel Analytics:</strong> mede desempenho e uso agregado da plataforma sem criar um perfil publicitário individual.</li>
              <li><strong>Google Analytics e Meta Pixel:</strong> são opcionais e só carregam depois que você autoriza cookies de análise.</li>
            </ul>
            Recusar cookies opcionais não limita as funções clínicas da plataforma.
            <AnalyticsConsentSettings />
          </Section>

          <Section title="8. Segurança">
            Adotamos criptografia em trânsito (HTTPS) e em repouso, autenticação opcional via OAuth,
            controle de acesso por papel (paciente, especialista, admin) e logs de auditoria.
            Acesso a dados sensíveis (CPF, conversas com IA, registros de saúde) é restrito ao próprio
            titular e ao especialista vinculado, via Row Level Security do Postgres.
          </Section>

          <Section title="9. Retenção">
            Mantemos seus dados enquanto sua conta estiver ativa. Após solicitação de exclusão, dados
            pessoais são <strong>anonimizados imediatamente</strong> e removidos permanentemente em
            <strong> até 30 dias</strong>. Registros financeiros podem ser retidos por 5 anos por
            exigência fiscal (Lei nº 10.406/2002, art. 206).
          </Section>

          <Section title="10. Encarregado (DPO)">
            Para qualquer dúvida ou solicitação, contate nosso DPO em{" "}
            <a href="mailto:privacidade@apexy.app" className="text-brand-primary underline">
              privacidade@apexy.app
            </a>
            .
          </Section>

          <Section title="11. Alterações">
            Podemos atualizar esta política. Notificaremos por e-mail e em destaque no app sempre que
            houver mudanças relevantes. A versão atual e data de última atualização aparecem no topo
            desta página.
          </Section>
        </div>
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="font-syne text-lg font-bold text-text-primary mb-2">{title}</h2>
      <div className="text-text-muted">{children}</div>
    </section>
  );
}
