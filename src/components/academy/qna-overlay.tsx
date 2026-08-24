'use client';
import { useEffect, useRef, useState } from 'react';
import { Sparkles, X, Loader2 } from 'lucide-react';

type Props = {
  open: boolean;
  tutorialId: string;
  tutorialTitle: string;
  timestampSec: number;
  onClose: () => void;
};

export function QnAOverlay({ open, tutorialId, tutorialTitle, timestampSec, onClose }: Props) {
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (open) {
      setQuestion('');
      setAnswer(null);
      setError(null);
      // Focus next tick to ensure element is mounted
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  async function submit(e?: React.FormEvent) {
    if (e) e.preventDefault();
    const q = question.trim();
    if (!q || loading) return;
    setLoading(true);
    setError(null);
    setAnswer(null);
    try {
      const res = await fetch('/api/academy/qna', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tutorialId, question: q, timestampSec }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error ?? 'Erro ao consultar Apex');
      } else {
        setAnswer(data.answer ?? 'Sem resposta.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'erro de rede');
    } finally {
      setLoading(false);
    }
  }

  if (!open) return null;

  const minutes = Math.floor(timestampSec / 60);
  const seconds = Math.floor(timestampSec % 60).toString().padStart(2, '0');

  return (
    <div className="absolute inset-0 z-40 flex items-end justify-center bg-black/70 backdrop-blur-sm rounded-lg overflow-hidden">
      <div className="w-full max-w-2xl m-3 rounded-2xl bg-[var(--material-card,#1a1a1f)] border border-[var(--color-border,rgba(255,255,255,0.1))] shadow-2xl">
        <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--color-border,rgba(255,255,255,0.1))]">
          <div className="flex items-center gap-2">
            <Sparkles className="size-4 text-brand-primary" />
            <span className="font-syne text-sm font-semibold">Pergunte ao Apex</span>
            <span className="text-xs text-text-muted">
              · pausado em {minutes}:{seconds}
            </span>
          </div>
          <button
            onClick={onClose}
            aria-label="Fechar"
            className="rounded-full p-1.5 hover:bg-white/5 text-text-muted"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="p-4 space-y-3 max-h-[60vh] overflow-y-auto">
          <p className="text-xs text-text-muted">
            Sobre &ldquo;{tutorialTitle}&rdquo; - Apex usa o trecho do vídeo perto da sua pausa pra responder.
          </p>

          <form onSubmit={submit} className="space-y-2">
            <textarea
              ref={inputRef}
              rows={2}
              maxLength={500}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ex: por que ela falou em 1.8 g/kg e não 2 g/kg?"
              className="w-full rounded-xl bg-[var(--material-control,rgba(255,255,255,0.04))] border border-[var(--color-border,rgba(255,255,255,0.1))] p-3 text-sm outline-none focus:border-brand-primary resize-none"
              onKeyDown={(e) => {
                if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) submit();
              }}
            />
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-text-muted">Cmd/Ctrl+Enter envia</span>
              <button
                type="submit"
                disabled={loading || !question.trim()}
                className="rounded-full bg-brand-primary px-4 py-1.5 text-xs font-semibold text-black disabled:opacity-40 inline-flex items-center gap-1.5"
              >
                {loading && <Loader2 className="size-3 animate-spin" />}
                Perguntar
              </button>
            </div>
          </form>

          {error && (
            <p className="text-xs text-red-400 bg-red-400/10 p-2 rounded-md">{error}</p>
          )}

          {answer && (
            <div className="rounded-xl bg-brand-primary/5 border border-brand-primary/20 p-3 space-y-2 animate-in fade-in">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-brand-primary">
                <Sparkles className="size-3" /> Apex
              </div>
              <p className="text-sm whitespace-pre-wrap leading-relaxed">{answer}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

