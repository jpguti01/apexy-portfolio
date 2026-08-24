'use client';

import { useState } from 'react';
import { Bell, Check, Loader2, AlertTriangle, Sparkles } from 'lucide-react';
import { ModalShell } from './_shell';

interface Props {
  featureKey: string;
  onClose: () => void;
}

const FEATURE_LABELS: Record<string, { title: string; description: string }> = {
  'google-calendar': {
    title: 'Google Calendar (2 vias)',
    description: 'Sincronização bidirecional — eventos do Apexy aparecem no Google e vice-versa.',
  },
  outlook: {
    title: 'Microsoft Outlook',
    description: 'Sincronização com Outlook / Microsoft 365.',
  },
  zoom: {
    title: 'Zoom',
    description: 'Cria reuniões Zoom automaticamente em cada consulta confirmada.',
  },
  'google-meet': {
    title: 'Google Meet',
    description: 'Link de Meet gerado automaticamente em cada consulta.',
  },
  'whatsapp-business': {
    title: 'WhatsApp Business API',
    description: 'API oficial pra disparo de campanhas e templates aprovados.',
  },
  slack: {
    title: 'Slack',
    description: 'Notificações de novos pacientes e pagamentos no Slack.',
  },
  mailchimp: {
    title: 'Mailchimp',
    description: 'Sincronize lista de pacientes com Mailchimp.',
  },
  brevo: {
    title: 'Brevo',
    description: 'Integração com Brevo pra automações de email e WhatsApp.',
  },
  zapier: {
    title: 'Zapier',
    description: 'Conecte o Apexy com 5000+ apps via Zapier.',
  },
  make: {
    title: 'Make',
    description: 'Cenários visuais conectando Apexy a centenas de apps.',
  },
  'junction-wearables': {
    title: 'Wearables (Apexy Connect)',
    description: 'Dados de Apple Watch, Garmin, Whoop, Oura e 300+ dispositivos.',
  },
  notion: {
    title: 'Notion',
    description: 'Exporte planos e anotações pra databases do Notion.',
  },
  'custom-integration': {
    title: 'Sugerir nova integração',
    description: 'Conte qual ferramenta você precisa que conectemos.',
  },
};

export function WaitlistModal({ featureKey, onClose }: Props) {
  const meta = FEATURE_LABELS[featureKey] ?? {
    title: 'Lista de espera',
    description: 'Avisaremos você assim que essa integração ficar disponível.',
  };
  const isCustom = featureKey === 'custom-integration';

  const [note, setNote] = useState('');
  const [state, setState] = useState<'idle' | 'loading' | 'done' | 'error'>('idle');
  const [error, setError] = useState<string | null>(null);

  async function join() {
    setState('loading');
    setError(null);
    try {
      const res = await fetch('/api/feature-waitlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ feature_key: featureKey, note: note.trim() || null }),
      });
      if (!res.ok) {
        const json = (await res.json().catch(() => ({}))) as { error?: string };
        setError(json.error ?? 'Erro ao enviar.');
        setState('error');
        return;
      }
      setState('done');
    } catch {
      setError('Erro de rede.');
      setState('error');
    }
  }

  return (
    <ModalShell
      title={meta.title}
      subtitle={isCustom ? 'Sua sugestão entra na fila de roadmap.' : 'Avise-me quando estiver disponível.'}
      onClose={onClose}
      size="sm"
      footer={
        state === 'done' ? (
          <button onClick={onClose} className="btn-primary w-auto px-4 py-2 text-sm">
            Pronto
          </button>
        ) : (
          <>
            <button onClick={onClose} className="btn-secondary px-4 py-2 text-sm">
              Cancelar
            </button>
            <button
              onClick={join}
              disabled={state === 'loading' || (isCustom && note.trim().length < 5)}
              className="btn-primary w-auto px-4 py-2 text-sm inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              {state === 'loading' ? (
                <Loader2 size={12} className="animate-spin" />
              ) : (
                <Bell size={12} />
              )}
              {state === 'loading' ? 'Enviando…' : 'Entrar na lista'}
            </button>
          </>
        )
      }
    >
      {state === 'done' ? (
        <section className="bg-brand-primary/5 border border-brand-primary/30 rounded-input p-5 text-center">
          <Check size={28} className="text-brand-primary mx-auto mb-2" />
          <p className="text-[14px] font-semibold text-text-primary">Recebemos sua sugestão</p>
          <p className="text-[12px] text-text-muted mt-1">
            Vamos avisar por email assim que essa integração estiver pronta. Clientes
            Master têm prioridade no roadmap.
          </p>
        </section>
      ) : (
        <>
          <section className="bg-[var(--material-card)] rounded-input p-4">
            <div className="flex items-start gap-3">
              <Sparkles size={16} className="text-brand-primary shrink-0 mt-0.5" />
              <p className="text-[12.5px] text-text-muted">{meta.description}</p>
            </div>
          </section>

          {isCustom && (
            <div className="space-y-1.5">
              <label className="label-eyebrow block">Qual integração você precisa?</label>
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={4}
                placeholder="ex: Hubspot pra CRM, RD Station, Pipedrive, Active Campaign…"
                maxLength={500}
                className="w-full bg-[var(--material-control)] border border-[var(--color-border)] rounded-input p-3 text-sm text-text-primary outline-none focus:border-brand-primary/40 resize-none"
              />
              <p className="text-[11px] text-text-faint">{note.length}/500</p>
            </div>
          )}

          {!isCustom && (
            <p className="text-[12px] text-text-muted">
              Entre na lista pra ser avisado por email assim que liberar. Clientes
              Master têm prioridade.
            </p>
          )}

          {error && (
            <p className="text-[12px] text-danger flex items-center gap-1.5">
              <AlertTriangle size={12} /> {error}
            </p>
          )}
        </>
      )}
    </ModalShell>
  );
}
