'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { AlertTriangle } from 'lucide-react';
import { useAutoSave } from '../../_components/hooks/use-auto-save';
import { useCriticalAction } from '../../_components/hooks/use-critical-action';
import { CriticalConfirmModal } from '../../_components/critical-confirm-modal';
import { usePublicPreview } from '../../_components/public-preview-provider';

interface Initial {
  public_slug: string | null;
  is_listed_in_marketplace: boolean;
  public_city: string | null;
  public_consultation_mode: 'online' | 'presencial' | 'both';
  has_min_profile: boolean;
}

export function MarketplaceForm({ initial }: { initial: Initial }) {
  const router = useRouter();
  const { patch } = usePublicPreview();
  const [listed, setListed] = useState(initial.is_listed_in_marketplace);
  const [city, setCity] = useState(initial.public_city);
  const [mode, setMode] = useState(initial.public_consultation_mode);
  const [pendingSlug, setPendingSlug] = useState(initial.public_slug ?? '');

  useEffect(() => {
    patch({ city, isListedInMarketplace: listed, publicSlug: initial.public_slug });
  }, [city, listed, patch, initial.public_slug]);

  // Auto-save listed/city/mode
  useAutoSave({
    value: { is_listed_in_marketplace: listed, public_city: city, public_consultation_mode: mode },
    initial: {
      is_listed_in_marketplace: initial.is_listed_in_marketplace,
      public_city: initial.public_city,
      public_consultation_mode: initial.public_consultation_mode,
    },
    onSave: async (v) => {
      const res = await fetch('/api/doctor-settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          marketplace: {
            ...v,
            public_slug: initial.public_slug,
          },
        }),
      });
      if (!res.ok) throw new Error(((await res.json()) as { error?: string }).error ?? 'Erro');
      router.refresh();
    },
    enabled: initial.has_min_profile || !listed,
  });

  // Crítico: trocar slug
  const slugAction = useCriticalAction({
    title: 'Mudar URL pública?',
    body: (
      <div>
        <p className="mb-2">Sua URL pública mudará pra:</p>
        <code className="block bg-[var(--material-control)] rounded-input px-3 py-2 text-xs">
          apexy.com.br/nutricionistas/{pendingSlug || '...'}
        </code>
        <p className="mt-2 inline-flex items-center gap-1.5 text-amber-400 text-xs">
          <AlertTriangle className="size-3.5" />
          Links antigos pra <code>{initial.public_slug}</code> deixarão de funcionar.
        </p>
      </div>
    ),
    confirmLabel: 'Mudar URL',
    variant: 'warning',
    actionKey: 'slug_change',
    onConfirm: async () => {
      const res = await fetch('/api/doctor-settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          marketplace: {
            public_slug: pendingSlug,
            is_listed_in_marketplace: listed,
            public_city: city,
            public_consultation_mode: mode,
          },
        }),
      });
      if (!res.ok) throw new Error(((await res.json()) as { error?: string }).error ?? 'Erro');
      router.refresh();
    },
  });

  return (
    <>
      {!initial.has_min_profile && (
        <div className="bg-amber-400/10 border border-amber-400/30 rounded-card p-4 flex gap-3">
          <AlertTriangle size={16} className="text-amber-400 shrink-0 mt-0.5" />
          <div className="text-sm">
            <p className="text-text-primary font-medium">Perfil incompleto</p>
            <p className="text-text-muted text-[12px] mt-0.5">
              Pra listar no marketplace, complete: bio, foto e preço da primeira consulta em{' '}
              <a href="/preferencias/perfil/identidade" className="text-brand-primary underline">
                Identidade
              </a>.
            </p>
          </div>
        </div>
      )}

      <section className="bg-surface border border-[var(--color-border)] rounded-card p-6 space-y-5">
        <label className="flex items-center justify-between gap-3 cursor-pointer">
          <div>
            <p className="text-sm text-text-primary font-medium">Listado no marketplace público</p>
            <p className="text-[11px] text-text-muted">
              Pacientes podem te encontrar em <code>/nutricionistas</code>
            </p>
          </div>
          <button
            type="button"
            onClick={() => initial.has_min_profile && setListed((v) => !v)}
            disabled={!initial.has_min_profile}
            className={`relative w-9 h-5 rounded-full transition-colors disabled:opacity-30 ${
              listed ? 'bg-brand-primary' : 'bg-[var(--material-active)]'
            }`}
          >
            <span className={`absolute top-0.5 size-4 bg-white rounded-full transition-all ${
              listed ? 'left-[18px]' : 'left-0.5'
            }`} />
          </button>
        </label>

        <div>
          <p className="label-eyebrow mb-1.5">URL pública</p>
          <div className="flex gap-2 items-center">
            <code className="text-[12px] text-text-faint">apexy.com.br/nutricionistas/</code>
            <input
              value={pendingSlug}
              onChange={(e) => setPendingSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
              placeholder="seu-nome"
              className="flex-1 bg-[var(--material-control)] border border-[var(--color-border)] rounded-input px-3 py-2 text-sm font-mono text-text-primary outline-none"
            />
            {pendingSlug && pendingSlug !== initial.public_slug && (
              <button
                onClick={slugAction.trigger}
                className="btn-primary w-auto shrink-0 px-3 py-2 text-xs whitespace-nowrap"
              >
                Atualizar
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <label className="block">
            <span className="label-eyebrow block mb-1.5">Cidade pública</span>
            <input
              value={city ?? ''}
              onChange={(e) => setCity(e.target.value || null)}
              placeholder="São Paulo, SP"
              className="w-full bg-[var(--material-control)] border border-[var(--color-border)] rounded-input px-3 py-2 text-sm text-text-primary outline-none"
            />
          </label>
          <div className="block">
            <span className="label-eyebrow block mb-1.5">Modo de consulta</span>
            <div className="flex gap-1 bg-[var(--material-control)] border border-[var(--color-border)] rounded-input p-0.5">
              {(['online', 'presencial', 'both'] as const).map((m) => (
                <button
                  key={m}
                  onClick={() => setMode(m)}
                  className={`flex-1 px-2 py-1.5 rounded-input text-xs transition-colors ${
                    mode === m ? 'bg-[var(--material-active)] text-text-primary' : 'text-text-muted'
                  }`}
                >
                  {m === 'online' ? 'Online' : m === 'presencial' ? 'Presencial' : 'Ambos'}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      <CriticalConfirmModal {...slugAction.modalProps} />
    </>
  );
}
