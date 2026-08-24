'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Lightbulb,
  Loader2,
  RefreshCw,
  Undo2,
  User,
  type LucideIcon,
} from 'lucide-react';
import { ApexyIconBadge, type ApexyIconTone } from '@/components/brand/apexy-icon-badge';

export type ConflictRow = {
  id: string;
  patient_name: string | null;
  archived_content: string;
  archived_kind: string;
  archived_created_at: string;
  new_content: string;
  new_kind: string;
  new_created_at: string;
  resolution_kind: string;
  reason: string;
  confidence: number | null;
  created_at: string;
};

type Props = {
  conflicts: ConflictRow[];
  resolutionLabels: Record<string, { label: string; color: string }>;
};

const RESOLUTION_ICON_META: Record<string, { icon: LucideIcon; tone: ApexyIconTone }> = {
  contradiction: { icon: AlertTriangle, tone: 'red' },
  update: { icon: RefreshCw, tone: 'gold' },
  superseded: { icon: CheckCircle2, tone: 'lime' },
};

function timeAgo(iso: string): string {
  if (!iso) return '';
  const diff = Date.now() - new Date(iso).getTime();
  const hours = Math.floor(diff / 3_600_000);
  if (hours < 1) return 'agora';
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d`;
  return new Date(iso).toLocaleDateString('pt-BR');
}

export function ConflictsQueue({ conflicts, resolutionLabels }: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function revert(id: string) {
    if (!window.confirm('Reverter esta resolução? A memória antiga voltará a ficar ativa.')) return;
    setBusy(id);
    setError(null);
    try {
      const res = await fetch(`/api/agents/memorias-conflitos/${id}/revert`, { method: 'POST' });
      const data = await res.json();
      if (!res.ok) setError(data.error ?? 'erro');
      else router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'erro de rede');
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-3">
      {error && (
        <p className="rounded-xl bg-red-400/10 border border-red-400/30 p-3 text-sm text-red-400 inline-flex items-center gap-2">
          <AlertTriangle className="size-4" /> {error}
        </p>
      )}
      {conflicts.map((c) => {
        const label = resolutionLabels[c.resolution_kind] ?? {
          label: c.resolution_kind, color: 'text-text-default'
        };
        const meta = RESOLUTION_ICON_META[c.resolution_kind] ?? { icon: Lightbulb, tone: 'slate' as const };
        const isBusy = busy === c.id;
        const confPct = c.confidence ? Math.round(c.confidence * 100) : null;
        return (
          <article
            key={c.id}
            className="rounded-2xl bg-[var(--material-card,rgba(255,255,255,0.03))] border border-[var(--color-border,rgba(255,255,255,0.1))] p-4 space-y-3"
          >
            <header className="flex items-start justify-between gap-3 flex-wrap">
              <div className="space-y-1 min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap text-xs">
                  <span className={`uppercase tracking-wider font-semibold inline-flex items-center gap-1.5 ${label.color}`}>
                    <ApexyIconBadge icon={meta.icon} tone={meta.tone} size="xs" active />
                    {label.label}
                  </span>
                  {c.patient_name && (
                    <>
                      <span className="text-text-muted">·</span>
                      <span className="inline-flex items-center gap-1 font-medium">
                        <User className="size-3" /> {c.patient_name}
                      </span>
                    </>
                  )}
                  {confPct !== null && (
                    <>
                      <span className="text-text-muted">·</span>
                      <span className={confPct >= 90 ? 'text-green-400' : 'text-amber-400'}>
                        {confPct}% conf
                      </span>
                    </>
                  )}
                </div>
                <p className="text-xs text-text-muted italic inline-flex items-center gap-1.5">
                  <Lightbulb className="size-3" /> {c.reason}
                </p>
              </div>
              <div className="text-[10px] text-text-muted whitespace-nowrap flex items-center gap-1 shrink-0">
                <Clock className="size-3" /> {timeAgo(c.created_at)}
              </div>
            </header>

            <div className="grid md:grid-cols-[1fr_auto_1fr] gap-3 items-center">
              {/* Archived (old) */}
              <div className="rounded-xl bg-red-400/[0.06] border border-red-400/20 p-3 space-y-1">
                <div className="flex items-center justify-between gap-2 text-[10px]">
                  <span className="uppercase tracking-wider text-red-400/90 font-semibold">Arquivada</span>
                  {c.archived_created_at && (
                    <span className="text-text-muted">{timeAgo(c.archived_created_at)} atrás</span>
                  )}
                </div>
                <p className="text-xs leading-relaxed line-through text-text-muted">
                  {c.archived_content}
                </p>
              </div>

              <ArrowRight className="size-4 text-brand-primary mx-auto hidden md:block" />

              {/* New */}
              <div className="rounded-xl bg-brand-primary/[0.06] border border-brand-primary/20 p-3 space-y-1">
                <div className="flex items-center justify-between gap-2 text-[10px]">
                  <span className="uppercase tracking-wider text-brand-primary font-semibold">Substituída por</span>
                  {c.new_created_at && (
                    <span className="text-text-muted">{timeAgo(c.new_created_at)} atrás</span>
                  )}
                </div>
                <p className="text-xs leading-relaxed">{c.new_content}</p>
              </div>
            </div>

            <footer className="flex items-center justify-end gap-2">
              <button
                disabled={isBusy}
                onClick={() => revert(c.id)}
                className="rounded-full bg-white/5 border border-white/10 text-text-muted hover:text-text-default px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-40"
              >
                {isBusy ? <Loader2 className="size-3 animate-spin" /> : <Undo2 className="size-3" />}
                Reverter
              </button>
            </footer>
          </article>
        );
      })}
    </div>
  );
}
