'use client';

import { AlertTriangle, CheckCircle2, FileText, MessageSquare, Send, Webhook } from 'lucide-react';
import { CopyField, ModalShell } from './_shell';

interface Props {
  siteUrl: string;
  configured: boolean;
  instanceName: string | null;
  onClose: () => void;
}

export function WhatsappModal({ siteUrl, configured, instanceName, onClose }: Props) {
  const webhookUrl = `${siteUrl.replace(/\/$/, '')}/api/webhooks/whatsapp/evolution`;

  return (
    <ModalShell
      title="WhatsApp dedicado"
      subtitle="Canal Evolution API para mensagens aprovadas, planos, cobranças e histórico de conversa."
      onClose={onClose}
      size="lg"
      footer={
        <>
          <button onClick={onClose} className="btn-secondary px-4 py-2 text-sm">
            Fechar
          </button>
          <a
            href="https://wa.me/5500000000000?text=Quero%20revisar%20meu%20canal%20WhatsApp%20dedicado%20na%20Apexy"
            target="_blank"
            rel="noopener noreferrer"
            className="btn-primary w-auto px-4 py-2 text-sm inline-flex items-center gap-1.5"
          >
            <MessageSquare size={12} /> Revisar canal
          </a>
        </>
      }
    >
      <section
        className={`rounded-input border p-4 ${
          configured
            ? 'border-brand-primary/30 bg-brand-primary/5'
            : 'border-amber-400/30 bg-amber-400/10'
        }`}
      >
        <div className="flex items-start gap-3">
          {configured ? (
            <CheckCircle2 size={17} className="text-brand-primary shrink-0 mt-0.5" />
          ) : (
            <AlertTriangle size={17} className="text-amber-300 shrink-0 mt-0.5" />
          )}
          <div>
            <p className="text-[13px] font-semibold text-text-primary">
              {configured ? 'Evolution API configurada' : 'Configuração de ambiente pendente'}
            </p>
            <p className="text-[12px] text-text-muted mt-0.5">
              {configured
                ? `Instância ativa${instanceName ? `: ${instanceName}` : ''}. O Apexy já consegue disparar mensagens aprovadas pelo fluxo clínico.`
                : 'Defina EVOLUTION_API_URL, EVOLUTION_API_KEY e EVOLUTION_INSTANCE_NAME no ambiente de produção para ativar disparos automáticos.'}
            </p>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <Capability icon={Send} title="Envios aprovados" body="Mensagens financeiras, CRM e follow-ups passam por aprovação explícita antes do disparo." />
        <Capability icon={FileText} title="Planos por mídia" body="Planos alimentares e prescrições podem ser enviados como arquivo pelo canal dedicado." />
        <Capability icon={Webhook} title="Entrada de mensagens" body="O webhook nativo recebe mensagens da Evolution e grava o histórico no contexto clínico." />
        <Capability icon={MessageSquare} title="Canal de suporte" body="O mesmo canal pode ser revisado com a equipe para troca de número, instância ou política de envio." />
      </section>

      <section className="space-y-3 rounded-input border border-[var(--color-hairline)] bg-[var(--material-card)] p-4">
        <div>
          <p className="text-[13px] font-semibold text-text-primary">Webhook de entrada</p>
          <p className="text-[12px] text-text-muted mt-0.5">
            Configure esta URL na Evolution para eventos <code className="bg-[var(--material-control)] px-1 rounded">messages.upsert</code>.
          </p>
        </div>
        <CopyField value={webhookUrl} />
      </section>
    </ModalShell>
  );
}

function Capability({
  icon: Icon,
  title,
  body,
}: {
  icon: React.ComponentType<{ size?: number; className?: string }>;
  title: string;
  body: string;
}) {
  return (
    <article className="rounded-input border border-[var(--color-hairline)] bg-[var(--material-card)] p-4">
      <div className="flex items-center gap-2 mb-1.5">
        <Icon size={14} className="text-brand-primary" />
        <p className="text-[13px] font-semibold text-text-primary">{title}</p>
      </div>
      <p className="text-[12px] text-text-muted leading-relaxed">{body}</p>
    </article>
  );
}
