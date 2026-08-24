'use client';

import { useCallback, useEffect, useState } from 'react';
import { MessageSquareHeart, Star, X } from 'lucide-react';
import { cn } from '@/lib/utils';

type Category = 'geral' | 'bug' | 'sugestao' | 'elogio';

const CATEGORY_OPTIONS: { value: Category; label: string }[] = [
  { value: 'geral', label: 'Geral' },
  { value: 'sugestao', label: 'Sugestão' },
  { value: 'bug', label: 'Problema' },
  { value: 'elogio', label: 'Elogio' },
];

export function FeedbackButton() {
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [category, setCategory] = useState<Category>('geral');
  const [message, setMessage] = useState('');
  const [improvement, setImprovement] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const close = useCallback(() => {
    if (busy) return;
    setOpen(false);
    setTimeout(() => {
      setRating(0);
      setHoverRating(0);
      setCategory('geral');
      setMessage('');
      setImprovement('');
      setSent(false);
      setError(null);
    }, 200);
  }, [busy]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, close]);

  async function submit() {
    if (busy) return;
    setError(null);
    if (rating < 1) {
      setError('Escolhe uma nota de 1 a 5 estrelas.');
      return;
    }
    if (message.trim().length === 0) {
      setError('Conta pra gente o que você quer falar.');
      return;
    }

    setBusy(true);
    try {
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rating,
          category,
          message: message.trim(),
          improvement: improvement.trim() || undefined,
          context: {
            path: typeof window !== 'undefined' ? window.location.pathname : null,
          },
        }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body?.error ?? 'erro');
      }
      setSent(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não deu pra enviar, tenta de novo.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="w-full flex items-center justify-between gap-3 p-4 rounded-cardLg bg-app-bg2 border border-border-subtle hover:border-border-strong transition-colors text-left"
      >
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-[var(--material-control)] flex items-center justify-center text-brand-primary">
            <MessageSquareHeart size={18} />
          </div>
          <div>
            <p className="text-sm font-semibold text-text-primary">Enviar feedback</p>
            <p className="text-xs text-text-muted mt-0.5">Sua opinião ajuda a Apex a melhorar</p>
          </div>
        </div>
        <span className="text-text-muted text-sm">→</span>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[70] flex items-end md:items-center justify-center bg-black/60 backdrop-blur-sm p-0 md:p-6"
          onClick={close}
        >
          <div
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            className="w-full md:max-w-lg bg-app-bg border border-border-subtle rounded-t-2xl md:rounded-cardLg p-6 max-h-[92dvh] overflow-y-auto"
          >
            <div className="flex items-start justify-between mb-5">
              <div>
                <h2 className="font-syne text-xl font-extrabold text-text-primary">
                  Enviar feedback
                </h2>
                <p className="text-xs text-text-muted mt-1">
                  Leva 30 segundos. A gente lê todos.
                </p>
              </div>
              <button
                onClick={close}
                aria-label="Fechar"
                className="p-2 -m-2 rounded-lg text-text-muted hover:text-text-primary hover:bg-[var(--material-active)] transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            {sent ? (
              <div className="py-8 text-center">
                <div className="w-14 h-14 rounded-full bg-brand-primary/15 mx-auto flex items-center justify-center mb-4">
                  <MessageSquareHeart size={24} className="text-brand-primary" />
                </div>
                <p className="font-syne text-lg font-bold text-text-primary mb-1">
                  Recebido — valeu!
                </p>
                <p className="text-sm text-text-muted mb-6 max-w-sm mx-auto">
                  Sua opinião foi enviada. Se for algo urgente, fala com a gente no suporte.
                </p>
                <button
                  onClick={close}
                  className="px-6 py-3 rounded-cardLg bg-brand-primary text-on-primary font-semibold"
                >
                  Fechar
                </button>
              </div>
            ) : (
              <>
                <div className="mb-5">
                  <label className="label-eyebrow mb-2 block">Como foi sua experiência?</label>
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((n) => {
                      const filled = n <= (hoverRating || rating);
                      return (
                        <button
                          key={n}
                          type="button"
                          aria-label={`${n} estrela${n > 1 ? 's' : ''}`}
                          onClick={() => setRating(n)}
                          onMouseEnter={() => setHoverRating(n)}
                          onMouseLeave={() => setHoverRating(0)}
                          className="p-1.5 -m-0.5 rounded-lg hover:bg-[var(--material-control)] transition-colors"
                        >
                          <Star
                            size={30}
                            className={cn(
                              'transition-colors',
                              filled
                                ? 'fill-[#F5C84C] text-[#F5C84C]'
                                : 'text-text-muted/50'
                            )}
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="mb-5">
                  <label className="label-eyebrow mb-2 block">Categoria</label>
                  <div className="flex flex-wrap gap-2">
                    {CATEGORY_OPTIONS.map((opt) => {
                      const active = category === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => setCategory(opt.value)}
                          className={cn(
                            'px-3.5 py-2 rounded-full border text-sm font-medium transition-all',
                            active
                              ? 'bg-brand-primary/10 border-brand-primary text-text-primary'
                              : 'bg-app-bg2 border-border-subtle text-text-muted hover:border-border-strong hover:text-text-primary'
                          )}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="mb-5">
                  <label htmlFor="fb-message" className="label-eyebrow mb-2 block">
                    O que você quer nos contar?
                  </label>
                  <textarea
                    id="fb-message"
                    value={message}
                    onChange={(e) => setMessage(e.target.value.slice(0, 2000))}
                    rows={4}
                    placeholder="Fala livremente — elogio, crítica, bug, o que funcionou, o que não funcionou…"
                    className="w-full p-3 rounded-card bg-app-bg2 border border-border-subtle focus:border-brand-primary text-sm text-text-primary placeholder:text-text-muted outline-none resize-none"
                  />
                  <p className="text-[11px] text-text-muted mt-1 text-right">
                    {message.length}/2000
                  </p>
                </div>

                <div className="mb-5">
                  <label htmlFor="fb-improvement" className="label-eyebrow mb-2 block">
                    O que melhoraria? <span className="text-text-muted normal-case">(opcional)</span>
                  </label>
                  <textarea
                    id="fb-improvement"
                    value={improvement}
                    onChange={(e) => setImprovement(e.target.value.slice(0, 2000))}
                    rows={3}
                    placeholder="Uma sugestão concreta pra ficar melhor ainda."
                    className="w-full p-3 rounded-card bg-app-bg2 border border-border-subtle focus:border-brand-primary text-sm text-text-primary placeholder:text-text-muted outline-none resize-none"
                  />
                </div>

                {error && (
                  <p className="text-sm text-danger mb-4" role="alert">
                    {error}
                  </p>
                )}

                <button
                  onClick={submit}
                  disabled={busy}
                  className="w-full py-4 rounded-cardLg bg-brand-primary text-on-primary font-semibold disabled:opacity-60"
                >
                  {busy ? 'Enviando…' : 'Enviar feedback'}
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
