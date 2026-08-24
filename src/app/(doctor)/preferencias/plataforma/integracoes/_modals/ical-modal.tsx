'use client';

import { useState } from 'react';
import { Calendar, RefreshCw, AlertTriangle, Loader2, Apple, ChevronDown } from 'lucide-react';
import { ModalShell, CopyField } from './_shell';

interface Props {
  siteUrl: string;
  initialToken: string | null;
  onClose: () => void;
}

export function ICalModal({ siteUrl, initialToken, onClose }: Props) {
  const [token, setToken] = useState(initialToken);
  const [rotating, setRotating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [openInstr, setOpenInstr] = useState<string | null>(null);

  const httpsUrl = token ? `${siteUrl}/api/ical/${token}` : '';
  const webcalUrl = token ? `webcal://${siteUrl.replace(/^https?:\/\//, '')}/api/ical/${token}` : '';

  async function rotate() {
    if (!confirm('Rotacionar gera uma URL nova e desconecta apps que usam a URL atual. Continuar?')) {
      return;
    }
    setRotating(true);
    setError(null);
    try {
      const res = await fetch('/api/integrations/ical/rotate', { method: 'POST' });
      const json = (await res.json()) as { token?: string; error?: string };
      if (!res.ok) {
        setError(json.error ?? 'Erro ao rotacionar.');
        return;
      }
      setToken(json.token ?? null);
    } catch {
      setError('Erro de rede.');
    } finally {
      setRotating(false);
    }
  }

  return (
    <ModalShell
      title="Feed iCal da sua agenda"
      subtitle="Assine no Google Calendar, Apple Calendar, Outlook ou qualquer app que aceite iCal."
      onClose={onClose}
      size="lg"
      footer={
        <button onClick={onClose} className="btn-primary w-auto px-4 py-2 text-sm">
          Pronto
        </button>
      }
    >
      <section className="bg-[var(--material-card)] rounded-input p-4 space-y-3">
        <div className="flex items-start gap-3">
          <Calendar size={16} className="text-brand-primary shrink-0 mt-0.5" />
          <div>
            <p className="text-[13px] font-semibold text-text-primary">Como funciona</p>
            <p className="text-[12px] text-text-muted mt-0.5">
              Read-only — você não consegue editar do app de calendário. Apps fazem
              GET periódico (5-30min). Cancele uma consulta no Apexy e ela some
              do seu calendário na próxima sincronização.
            </p>
          </div>
        </div>
      </section>

      <CopyField label="URL HTTPS (Google Calendar, Outlook web)" value={httpsUrl} />
      <CopyField label="URL WebCal (Apple Calendar, iOS Calendar)" value={webcalUrl} />

      <section className="space-y-1.5">
        <Instructions
          open={openInstr === 'google'}
          onToggle={() => setOpenInstr(openInstr === 'google' ? null : 'google')}
          icon={Calendar}
          title="Google Calendar"
        >
          <ol className="space-y-1 text-[12px] text-text-muted list-decimal pl-4">
            <li>Abra <span className="text-text-primary">calendar.google.com</span></li>
            <li>Na sidebar esquerda, em <em>Outros calendários</em>, clique no <strong>+</strong></li>
            <li>Selecione <strong>Por URL</strong></li>
            <li>Cole a <strong>URL HTTPS</strong> acima</li>
            <li>Clique em <strong>Adicionar calendário</strong></li>
          </ol>
        </Instructions>

        <Instructions
          open={openInstr === 'apple'}
          onToggle={() => setOpenInstr(openInstr === 'apple' ? null : 'apple')}
          icon={Apple}
          title="Apple Calendar (Mac / iPhone)"
        >
          <ol className="space-y-1 text-[12px] text-text-muted list-decimal pl-4">
            <li>Mac: <em>Arquivo → Nova assinatura de calendário</em></li>
            <li>iPhone: <em>Ajustes → Calendário → Contas → Adicionar conta → Outras → Adicionar calendário assinado</em></li>
            <li>Cole a <strong>URL WebCal</strong> acima</li>
            <li>Defina a frequência de atualização (recomendamos 15min)</li>
          </ol>
        </Instructions>

        <Instructions
          open={openInstr === 'outlook'}
          onToggle={() => setOpenInstr(openInstr === 'outlook' ? null : 'outlook')}
          icon={Calendar}
          title="Outlook"
        >
          <ol className="space-y-1 text-[12px] text-text-muted list-decimal pl-4">
            <li>Outlook.com → ícone de calendário → <em>Adicionar calendário → Assinar pela web</em></li>
            <li>Cole a <strong>URL HTTPS</strong> acima</li>
            <li>Nome: <em>Apexy</em> → <em>Importar</em></li>
          </ol>
        </Instructions>
      </section>

      <section className="bg-[var(--material-card)] rounded-input p-4 space-y-3">
        <div className="flex items-start gap-3">
          <AlertTriangle size={14} className="text-text-muted shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="text-[12.5px] font-semibold text-text-primary">Privacidade</p>
            <p className="text-[12px] text-text-muted mt-0.5">
              A URL é privada — quem tiver o link consegue ler sua agenda. Não
              compartilhe. Se vazar, rotacione abaixo.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={rotate}
            disabled={rotating}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-input border border-danger/30 text-danger hover:bg-danger/5 transition-colors disabled:opacity-50"
          >
            {rotating ? <Loader2 size={12} className="animate-spin" /> : <RefreshCw size={12} />}
            {rotating ? 'Rotacionando…' : 'Rotacionar URL'}
          </button>
          {error && <p className="text-[12px] text-danger">{error}</p>}
        </div>
      </section>
    </ModalShell>
  );
}

function Instructions({
  open,
  onToggle,
  icon: Icon,
  title,
  children,
}: {
  open: boolean;
  onToggle: () => void;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="border border-[var(--color-border)] rounded-input">
      <button
        onClick={onToggle}
        className="w-full flex items-center justify-between gap-3 px-3 py-2.5 text-left"
      >
        <span className="flex items-center gap-2 text-[13px] text-text-primary">
          <Icon size={14} /> {title}
        </span>
        <ChevronDown
          size={14}
          className={`text-text-muted transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>
      {open && <div className="px-3 pb-3 pt-1 border-t border-[var(--color-hairline)]">{children}</div>}
    </div>
  );
}
