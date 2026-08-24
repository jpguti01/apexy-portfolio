'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Megaphone, Loader2, AlertTriangle, CheckCircle2, ExternalLink } from 'lucide-react';
import { ModalShell } from './_shell';

interface Props {
  initialPixels: { meta: string | null; ga4: string | null; tiktok: string | null };
  onClose: () => void;
}

export function PixelsModal({ initialPixels, onClose }: Props) {
  const router = useRouter();
  const [meta, setMeta] = useState(initialPixels.meta ?? '');
  const [ga4, setGa4] = useState(initialPixels.ga4 ?? '');
  const [tiktok, setTiktok] = useState(initialPixels.tiktok ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  async function handleSave() {
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      const res = await fetch('/api/integrations/pixels', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          meta: meta.trim() || null,
          ga4: ga4.trim() || null,
          tiktok: tiktok.trim() || null,
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(json.error ?? 'Erro ao salvar.');
        return;
      }
      setSaved(true);
      router.refresh();
      setTimeout(() => setSaved(false), 2000);
    } catch {
      setError('Erro de rede.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <ModalShell
      title="Pixels de marketing"
      subtitle="Meta Pixel, Google Analytics 4 e TikTok Pixel disparam nos eventos do seu perfil público."
      onClose={onClose}
      size="lg"
      footer={
        <>
          <button onClick={onClose} className="btn-secondary px-4 py-2 text-sm">
            Cancelar
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="btn-primary w-auto px-4 py-2 text-sm inline-flex items-center gap-1.5 disabled:opacity-50"
          >
            {saving ? <Loader2 size={12} className="animate-spin" /> : <Megaphone size={12} />}
            {saving ? 'Salvando…' : 'Salvar'}
          </button>
        </>
      }
    >
      <section className="bg-[var(--material-card)] rounded-input p-4">
        <p className="text-[12px] text-text-muted">
          Eventos disparados automaticamente:{' '}
          <strong className="text-text-primary">PageView</strong> (visualização do
          perfil), <strong className="text-text-primary">Lead</strong> (clique em
          agendar), <strong className="text-text-primary">Purchase</strong>{' '}
          (pagamento confirmado). Sem código adicional.
        </p>
      </section>

      <PixelField
        label="Meta Pixel"
        placeholder="123456789012345"
        helpUrl="https://business.facebook.com/events_manager2/list/pixel"
        helpText="Encontre seu Pixel ID no Events Manager → Fontes de Dados"
        value={meta}
        onChange={setMeta}
        format="numérico, 15-16 dígitos"
      />

      <PixelField
        label="Google Analytics 4"
        placeholder="G-XXXXXXXXXX"
        helpUrl="https://analytics.google.com/analytics/web/"
        helpText="GA4 → Admin → Fluxos de dados → Detalhes do fluxo da Web"
        value={ga4}
        onChange={setGa4}
        format="começa com G- seguido de 10 caracteres"
      />

      <PixelField
        label="TikTok Pixel"
        placeholder="CXXXXXXXXXXXXXXXXXXX"
        helpUrl="https://ads.tiktok.com/i18n/events_manager_v2"
        helpText="TikTok Ads → Tools → Events Manager → Web Events"
        value={tiktok}
        onChange={setTiktok}
        format="começa com C seguido de letras/números"
      />

      {error && (
        <p className="text-[12px] text-danger flex items-center gap-1.5">
          <AlertTriangle size={12} /> {error}
        </p>
      )}
      {saved && (
        <p className="text-[12px] text-brand-primary flex items-center gap-1.5">
          <CheckCircle2 size={12} /> Pixels atualizados.
        </p>
      )}

      <section className="bg-[var(--material-card)] rounded-input p-4">
        <p className="text-[11.5px] text-text-muted">
          <strong className="text-text-primary">Privacidade:</strong> os pixels só
          carregam pra visitantes do seu perfil público que aceitaram cookies. Não
          afetamos o app interno (paciente/médico). Conformidade LGPD via consent
          banner.
        </p>
      </section>
    </ModalShell>
  );
}

function PixelField({
  label,
  placeholder,
  helpUrl,
  helpText,
  value,
  onChange,
  format,
}: {
  label: string;
  placeholder: string;
  helpUrl: string;
  helpText: string;
  value: string;
  onChange: (v: string) => void;
  format: string;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label className="label-eyebrow">{label}</label>
        <a
          href={helpUrl}
          target="_blank"
          rel="noreferrer"
          className="text-[11px] text-text-muted hover:text-brand-primary inline-flex items-center gap-1"
        >
          Onde encontrar <ExternalLink size={10} />
        </a>
      </div>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full bg-[var(--material-control)] border border-[var(--color-border)] rounded-input px-3 py-2 text-sm text-text-primary outline-none focus:border-brand-primary/40 font-mono"
      />
      <p className="text-[11px] text-text-faint">
        {helpText} · <span className="text-text-muted">{format}</span>
      </p>
    </div>
  );
}
