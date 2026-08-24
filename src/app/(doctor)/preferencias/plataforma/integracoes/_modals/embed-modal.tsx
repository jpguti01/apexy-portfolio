'use client';

import { useState } from 'react';
import { Globe, Lock } from 'lucide-react';
import { ModalShell, CopyField } from './_shell';

interface Props {
  siteUrl: string;
  publicSlug: string | null;
  onClose: () => void;
}

export function EmbedModal({ siteUrl, publicSlug, onClose }: Props) {
  const [variant, setVariant] = useState<'button' | 'iframe' | 'link'>('button');

  if (!publicSlug) {
    return (
      <ModalShell
        title="Botão de agendamento"
        subtitle="Disponível depois de ativar seu perfil público no marketplace."
        onClose={onClose}
        size="md"
        footer={
          <>
            <button onClick={onClose} className="btn-secondary px-4 py-2 text-sm">
              Fechar
            </button>
            <a
              href="/preferencias/perfil/marketplace"
              className="btn-primary w-auto px-4 py-2 text-sm inline-flex items-center gap-1.5"
            >
              <Lock size={12} /> Ativar marketplace
            </a>
          </>
        }
      >
        <p className="text-[13px] text-text-muted">
          Pra colocar um botão de agendamento no seu site, blog ou bio, primeiro ative
          seu perfil público no marketplace e escolha um slug. Depois o link gerado
          aqui leva o cliente direto pra sua página de agendamento.
        </p>
      </ModalShell>
    );
  }

  const profileUrl = `${siteUrl}/nutricionistas/${publicSlug}`;

  const buttonSnippet = `<a
  href="${profileUrl}?utm_source=embed&utm_medium=button"
  target="_blank"
  rel="noopener"
  style="display:inline-flex;align-items:center;gap:8px;padding:12px 22px;background:#d4f56a;color:#1a1a1f;border-radius:999px;font-family:system-ui,sans-serif;font-weight:600;text-decoration:none;font-size:15px;box-shadow:0 2px 8px rgba(0,0,0,0.12)">
  Agendar consulta
</a>`;

  const iframeSnippet = `<iframe
  src="${profileUrl}?embed=1"
  style="width:100%;height:720px;border:0;border-radius:14px"
  loading="lazy"
  title="Apexy — Agendamento">
</iframe>`;

  const linkUrl = `${profileUrl}?utm_source=embed&utm_medium=link`;

  return (
    <ModalShell
      title="Botão de agendamento"
      subtitle="Cole no seu site, blog ou bio do Instagram pra capturar pacientes direto."
      onClose={onClose}
      size="lg"
      footer={
        <button onClick={onClose} className="btn-primary w-auto px-4 py-2 text-sm">
          Pronto
        </button>
      }
    >
      <section className="bg-[var(--material-card)] rounded-input p-4">
        <div className="flex items-start gap-3">
          <Globe size={16} className="text-brand-primary shrink-0 mt-0.5" />
          <p className="text-[12px] text-text-muted">
            Cada agendamento que vem por aqui é marcado como{' '}
            <code className="bg-[var(--material-control)] px-1 rounded text-text-primary">
              acquisition_source=embed
            </code>
            — você consegue ver no Ganhos quanto cada canal traz.
          </p>
        </div>
      </section>

      <div className="flex gap-1 flex-wrap">
        <VariantTab active={variant === 'button'} onClick={() => setVariant('button')}>
          Botão
        </VariantTab>
        <VariantTab active={variant === 'iframe'} onClick={() => setVariant('iframe')}>
          Iframe completo
        </VariantTab>
        <VariantTab active={variant === 'link'} onClick={() => setVariant('link')}>
          Só o link
        </VariantTab>
      </div>

      {variant === 'button' && (
        <>
          <p className="text-[12px] text-text-muted">
            Cole esse HTML em qualquer página. Funciona em Wordpress, Webflow,
            Wix, Shopify, Notion e qualquer editor HTML.
          </p>
          <CodeBlock value={buttonSnippet} />
          <PreviewButton url={profileUrl} />
        </>
      )}

      {variant === 'iframe' && (
        <>
          <p className="text-[12px] text-text-muted">
            Embute a página inteira de agendamento dentro do seu site. Mantém o
            cliente no seu domínio até confirmar a consulta.
          </p>
          <CodeBlock value={iframeSnippet} />
        </>
      )}

      {variant === 'link' && (
        <>
          <p className="text-[12px] text-text-muted">
            Pro link de bio do Instagram, Linktree, ou qualquer lugar que aceita só
            URL.
          </p>
          <CopyField value={linkUrl} />
        </>
      )}
    </ModalShell>
  );
}

function VariantTab({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`px-3 py-1.5 rounded-input text-[12px] border transition-colors ${
        active
          ? 'border-brand-primary/40 bg-brand-primary/10 text-text-primary'
          : 'border-[var(--color-border)] text-text-muted hover:text-text-primary'
      }`}
    >
      {children}
    </button>
  );
}

function CodeBlock({ value }: { value: string }) {
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      // ignore
    }
  }
  return (
    <div className="space-y-2">
      <pre className="bg-[var(--material-control)] border border-[var(--color-border)] rounded-input p-3 text-[11px] text-text-primary font-mono overflow-x-auto whitespace-pre">
        {value}
      </pre>
      <div className="flex justify-end">
        <button onClick={copy} className="btn-secondary px-3 py-1.5 text-xs">
          Copiar código
        </button>
      </div>
    </div>
  );
}

function PreviewButton({ url }: { url: string }) {
  return (
    <div className="bg-[var(--material-card)] border border-[var(--color-border)] rounded-input p-5 flex items-center justify-center">
      <a
        href={url}
        target="_blank"
        rel="noreferrer"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 8,
          padding: '12px 22px',
          background: '#d4f56a',
          color: '#1a1a1f',
          borderRadius: 999,
          fontWeight: 600,
          textDecoration: 'none',
          fontSize: 15,
        }}
      >
        Agendar consulta
      </a>
    </div>
  );
}
