'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Check, X, Edit3, Loader2, ChevronDown } from 'lucide-react';

type PendingRow = {
  id: string;
  name: string;
  slug: string;
  muscle_group: string;
  movement_pattern: string | null;
  equipment: string | null;
  required_tier: string;
  ai_confidence: number | null;
  ai_generated_at: string;
  primary_muscles: string[] | null;
  execution_steps: string[] | null;
};

export function ReviewQueue({ items }: { items: PendingRow[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function callAction(id: string, action: 'approve' | 'reject') {
    setBusy(id);
    setError(null);
    try {
      const res = await fetch(`/api/admin/exercise-library/${id}/ai-review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? 'erro');
      } else {
        router.refresh();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'erro');
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-2">
      {error && (
        <p className="rounded-xl bg-red-400/10 border border-red-400/30 p-3 text-sm text-red-400">⚠ {error}</p>
      )}
      {items.map((item) => {
        const isExpanded = expanded === item.id;
        const isBusy = busy === item.id;
        const confidencePct = item.ai_confidence ? Math.round(item.ai_confidence * 100) : null;
        return (
          <article
            key={item.id}
            className="rounded-2xl bg-[var(--material-card,rgba(255,255,255,0.03))] border border-[var(--color-border,rgba(255,255,255,0.1))] p-3 space-y-2"
          >
            <header className="flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <button
                  onClick={() => setExpanded(isExpanded ? null : item.id)}
                  className="rounded-full p-1.5 hover:bg-white/5 text-text-muted shrink-0"
                  aria-label={isExpanded ? 'Colapsar' : 'Expandir'}
                >
                  <ChevronDown
                    className={`size-4 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                  />
                </button>
                <div className="min-w-0">
                  <h3 className="font-semibold text-sm truncate">{item.name}</h3>
                  <div className="flex items-center gap-2 text-[10px] text-text-muted uppercase tracking-wider mt-0.5">
                    <span>{item.muscle_group}</span>
                    {item.movement_pattern && <><span>·</span><span>{item.movement_pattern}</span></>}
                    {item.equipment && <><span>·</span><span>{item.equipment}</span></>}
                    <span>·</span>
                    <span className={
                      item.required_tier === 'free' ? 'text-green-400'
                      : item.required_tier === 'pro' ? 'text-brand-primary'
                      : 'text-orange-400'
                    }>{item.required_tier}</span>
                    {confidencePct !== null && (
                      <>
                        <span>·</span>
                        <span className={
                          confidencePct >= 90 ? 'text-green-400'
                          : confidencePct >= 75 ? 'text-amber-400'
                          : 'text-red-400'
                        }>{confidencePct}% conf</span>
                      </>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  disabled={isBusy}
                  onClick={() => callAction(item.id, 'approve')}
                  className="rounded-full bg-brand-primary text-black px-3 py-1 text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-40"
                >
                  {isBusy ? <Loader2 className="size-3 animate-spin" /> : <Check className="size-3" />}
                  Aprovar
                </button>
                <button
                  disabled={isBusy}
                  onClick={() => callAction(item.id, 'reject')}
                  className="rounded-full bg-red-500/10 border border-red-400/30 text-red-400 px-3 py-1 text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-40"
                >
                  <X className="size-3" />
                  Rejeitar
                </button>
                <a
                  href={`/admin/exercicios/${item.id}/edit`}
                  className="rounded-full bg-white/5 border border-white/10 px-3 py-1 text-xs font-semibold inline-flex items-center gap-1"
                >
                  <Edit3 className="size-3" />
                  Editar
                </a>
              </div>
            </header>

            {isExpanded && (
              <div className="pl-9 space-y-2 text-xs">
                {item.primary_muscles && item.primary_muscles.length > 0 && (
                  <div>
                    <span className="text-text-muted">Músculos:</span>{' '}
                    <span>{item.primary_muscles.join(', ')}</span>
                  </div>
                )}
                {item.execution_steps && item.execution_steps.length > 0 && (
                  <div>
                    <span className="text-text-muted">Execução:</span>
                    <ol className="list-decimal list-inside mt-1 space-y-0.5">
                      {item.execution_steps.map((step, i) => (
                        <li key={i} className="text-text-default">{step}</li>
                      ))}
                    </ol>
                  </div>
                )}
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
}
