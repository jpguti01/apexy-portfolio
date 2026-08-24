'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AtSign, Camera, Sparkles, UserRound } from 'lucide-react';
import { normalizeHandle } from '@/lib/catalog/handle';
import { cn } from '@/lib/utils';
import { catalogFetch } from '@/lib/catalog/client';

export function HandlePicker() {
  const router = useRouter();
  const [handle, setHandle] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [status, setStatus] = useState<{
    state: 'idle' | 'checking' | 'ok' | 'err';
    msg?: string;
  }>({ state: 'idle' });
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    const h = normalizeHandle(handle);
    if (!h) {
      setStatus({ state: 'idle' });
      return;
    }
    setStatus({ state: 'checking' });
    const t = setTimeout(async () => {
      const res = await catalogFetch(`/api/catalog/handle/check?h=${encodeURIComponent(h)}`);
      const j = await res.json();
      if (j.available) setStatus({ state: 'ok', msg: `@${j.handle} esta livre` });
      else setStatus({ state: 'err', msg: j.reason ?? 'Ja esta em uso' });
    }, 350);
    return () => clearTimeout(t);
  }, [handle]);

  const canSubmit = status.state === 'ok' && displayName.trim().length >= 2 && !submitting;
  const normalizedHandle = normalizeHandle(handle);

  const submit = async () => {
    setSubmitting(true);
    setSubmitError(null);
    const res = await catalogFetch('/api/catalog/handle/claim', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        handle: normalizedHandle,
        displayName: displayName.trim(),
      }),
    });
    if (res.ok) {
      router.replace('/criar');
      router.refresh();
    } else {
      const j = await res.json().catch(() => ({}));
      setSubmitError(
        j.error === 'handle_taken'
          ? 'Esse username acabou de ser reservado. Escolha outro.'
          : 'Algo deu errado. Tente de novo.',
      );
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl px-5 py-8">
      <div className="rounded-[28px] border border-border-subtle bg-app-bg2/80 p-5 shadow-[0_26px_90px_-55px_rgba(212,245,106,0.7)] backdrop-blur-xl">
        <header className="mb-6">
          <p className="mb-2 inline-flex items-center gap-2 rounded-full border border-brand-primary/25 bg-brand-primary/10 px-3 py-1 font-syne text-[10px] font-bold uppercase tracking-[0.14em] text-brand-primary">
            <Sparkles size={12} />
            Perfil publico
          </p>
          <h1 className="font-syne text-2xl font-extrabold text-text-primary">Seu @ na Apexy</h1>
          <p className="mt-1 text-[13px] leading-relaxed text-text-muted">
            Configure como a comunidade vai encontrar voce. O nome aparece no perfil; o username vira seu link publico.
          </p>
        </header>

        <div className="mb-7 flex items-center justify-center gap-8">
          <button
            type="button"
            className="group relative flex h-24 w-24 items-center justify-center rounded-full border border-brand-primary/35 bg-brand-primary/10 text-brand-primary transition-transform hover:scale-[1.03]"
            aria-label="Adicionar foto de perfil"
          >
            <UserRound size={34} />
            <span className="absolute -bottom-1 -right-1 flex h-9 w-9 items-center justify-center rounded-full border border-background bg-brand-primary text-on-primary shadow-[0_0_22px_rgba(212,245,106,0.35)]">
              <Camera size={16} />
            </span>
          </button>
          <div className="flex h-24 w-24 items-center justify-center rounded-full border border-border-strong bg-background text-text-muted">
            <UserRound size={32} />
          </div>
        </div>

        <div className="divide-y divide-border-subtle rounded-2xl border border-border-subtle bg-background/70">
          <label className="grid gap-3 px-4 py-4 sm:grid-cols-[120px_1fr] sm:items-center">
            <span className="font-syne text-sm font-bold text-text-primary">Name</span>
            <input
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Joao Pedro Gutierrez"
              maxLength={60}
              className="min-h-10 bg-transparent text-[15px] font-semibold text-text-primary outline-none placeholder:text-text-muted/55"
            />
          </label>

          <label className="grid gap-3 px-4 py-4 sm:grid-cols-[120px_1fr] sm:items-center">
            <span className="font-syne text-sm font-bold text-text-primary">Username</span>
            <div>
              <div className="flex min-h-10 items-center rounded-input border border-transparent bg-app-bg3 px-3 transition-colors focus-within:border-brand-primary">
                <AtSign size={16} className="shrink-0 text-text-muted" />
                <input
                  value={handle}
                  onChange={(e) => setHandle(e.target.value)}
                  placeholder="seu_handle"
                  maxLength={20}
                  className="min-w-0 flex-1 bg-transparent px-2 text-[15px] font-semibold text-text-primary outline-none placeholder:text-text-muted/55"
                />
              </div>
              <p
                className={cn(
                  'mt-2 text-[12px]',
                  status.state === 'err'
                    ? 'text-brand-red'
                    : status.state === 'ok'
                      ? 'text-brand-primary'
                      : 'text-text-muted',
                )}
              >
                {status.msg ?? '3-20 caracteres, letras minusculas, numeros e _.'}
              </p>
            </div>
          </label>
        </div>

        <div className="mt-4 rounded-2xl border border-border-subtle bg-app-bg3/70 px-4 py-3">
          <p className="text-[11px] uppercase tracking-[0.12em] text-text-muted">Preview do link</p>
          <p className="mt-1 truncate font-syne text-sm font-bold text-text-primary">
            apexy.app/@{normalizedHandle || 'seu_handle'}
          </p>
        </div>

        <button
          type="button"
          onClick={submit}
          disabled={!canSubmit}
          className="mt-5 w-full rounded-card bg-brand-primary py-3 font-syne text-sm font-bold text-on-primary transition-opacity disabled:opacity-40"
        >
          {submitting ? 'Criando...' : 'Comecar a publicar'}
        </button>
        {submitError && <p className="mt-3 text-center text-[12px] text-brand-red">{submitError}</p>}
      </div>
    </div>
  );
}
