'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  Brain,
  Check,
  Clock,
  Edit3,
  Leaf,
  Loader2,
  MessageCircle,
  Pin,
  RefreshCw,
  Target,
  User,
  X,
  type LucideIcon,
} from 'lucide-react';
import { ApexyIconBadge, type ApexyIconTone } from '@/components/brand/apexy-icon-badge';

export type PendingMemory = {
  id: string;
  patient_id: string;
  patient_name: string | null;
  kind: string;
  content: string;
  tags: string[];
  importance: number;
  source_message: string | null;
  confidence: number | null;
  created_at: string;
};

type Props = {
  memories: PendingMemory[];
  kindLabels: Record<string, { label: string }>;
};

const KIND_ICON_META: Record<string, { icon: LucideIcon; tone: ApexyIconTone }> = {
  preferencia: { icon: Leaf, tone: 'lime' },
  contraindicacao: { icon: AlertTriangle, tone: 'red' },
  recomendacao_passada: { icon: RefreshCw, tone: 'gold' },
  observacao_clinica: { icon: Brain, tone: 'purple' },
  meta_paciente: { icon: Target, tone: 'lime' },
};

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const hours = Math.floor(diff / 3_600_000);
  if (hours < 1) return 'agora';
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d`;
  return new Date(iso).toLocaleDateString('pt-BR');
}

export function MemoriesQueue({ memories, kindLabels }: Props) {
  const router = useRouter();
  const [editing, setEditing] = useState<string | null>(null);
  const [editText, setEditText] = useState<string>('');
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function callAction(id: string, action: 'approve' | 'reject', edited_content?: string) {
    setBusy(id);
    setError(null);
    try {
      const res = await fetch(`/api/agents/memorias-pendentes/${id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, edited_content }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? 'erro');
      } else {
        router.refresh();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'erro de rede');
    } finally {
      setBusy(null);
      setEditing(null);
      setEditText('');
    }
  }

  return (
    <div className="space-y-3">
      {error && (
        <p className="rounded-xl bg-red-400/10 border border-red-400/30 p-3 text-sm text-red-400 inline-flex items-center gap-2">
          <AlertTriangle className="size-4" /> {error}
        </p>
      )}
      {memories.map((m) => {
        const label = kindLabels[m.kind] ?? { label: m.kind };
        const meta = KIND_ICON_META[m.kind] ?? { icon: Pin, tone: 'slate' as const };
        const isEditing = editing === m.id;
        const isBusy = busy === m.id;
        const confPct = m.confidence ? Math.round(m.confidence * 100) : null;
        return (
          <article
            key={m.id}
            className="rounded-2xl bg-[var(--material-card,rgba(255,255,255,0.03))] border border-[var(--color-border,rgba(255,255,255,0.1))] p-4 space-y-3"
          >
            <header className="flex items-start justify-between gap-3 flex-wrap">
              <div className="space-y-1 min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap text-xs">
                  <span className="uppercase tracking-wider text-text-muted font-semibold inline-flex items-center gap-1.5">
                    <ApexyIconBadge icon={meta.icon} tone={meta.tone} size="xs" active />
                    {label.label}
                  </span>
                  <span className="text-text-muted">·</span>
                  <span className="inline-flex items-center gap-1 font-medium">
                    <User className="size-3" /> {m.patient_name ?? 'paciente'}
                  </span>
                  <span className="text-text-muted">·</span>
                  <span className="text-text-muted">importância {m.importance}/5</span>
                  {confPct !== null && (
                    <>
                      <span className="text-text-muted">·</span>
                      <span className={
                        confPct >= 75 ? 'text-amber-400' : 'text-red-400'
                      }>{confPct}% conf</span>
                    </>
                  )}
                </div>
              </div>
              <div className="text-[10px] text-text-muted whitespace-nowrap flex items-center gap-1">
                <Clock className="size-3" /> {timeAgo(m.created_at)}
              </div>
            </header>

            {isEditing ? (
              <textarea
                value={editText}
                onChange={(e) => setEditText(e.target.value)}
                rows={3}
                maxLength={1000}
                className="w-full rounded-xl bg-white/[0.02] border border-brand-primary/30 p-3 text-sm outline-none focus:border-brand-primary"
              />
            ) : (
              <p className="rounded-xl bg-white/[0.02] border border-white/[0.04] p-3 text-sm leading-relaxed">
                {m.content}
              </p>
            )}

            {m.source_message && !isEditing && (
              <p className="text-[11px] text-text-muted italic line-clamp-2">
                <MessageCircle className="mr-1 inline size-3" />
                &ldquo;{m.source_message}&rdquo;
              </p>
            )}

            {m.tags.length > 0 && !isEditing && (
              <div className="flex flex-wrap gap-1">
                {m.tags.map((tag) => (
                  <span key={tag} className="text-[10px] rounded-full bg-white/5 border border-white/10 px-2 py-0.5">
                    {tag}
                  </span>
                ))}
              </div>
            )}

            <footer className="flex items-center gap-2 flex-wrap">
              {isEditing ? (
                <>
                  <button
                    disabled={isBusy || !editText.trim() || editText.trim().length < 8}
                    onClick={() => callAction(m.id, 'approve', editText)}
                    className="rounded-full bg-brand-primary text-black px-4 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-40"
                  >
                    {isBusy && <Loader2 className="size-3 animate-spin" />}
                    Salvar e aprovar
                  </button>
                  <button
                    onClick={() => { setEditing(null); setEditText(''); }}
                    className="text-xs text-text-muted hover:text-text-default"
                  >
                    Cancelar
                  </button>
                </>
              ) : (
                <>
                  <button
                    disabled={isBusy}
                    onClick={() => callAction(m.id, 'approve')}
                    className="rounded-full bg-brand-primary text-black px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-40"
                  >
                    {isBusy ? <Loader2 className="size-3 animate-spin" /> : <Check className="size-3" />}
                    Aprovar
                  </button>
                  <button
                    disabled={isBusy}
                    onClick={() => { setEditing(m.id); setEditText(m.content); }}
                    className="rounded-full bg-white/5 border border-white/10 px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-40"
                  >
                    <Edit3 className="size-3" />
                    Editar
                  </button>
                  <button
                    disabled={isBusy}
                    onClick={() => callAction(m.id, 'reject')}
                    className="rounded-full bg-red-500/10 border border-red-400/30 text-red-400 px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-40"
                  >
                    <X className="size-3" />
                    Descartar
                  </button>
                </>
              )}
            </footer>
          </article>
        );
      })}
    </div>
  );
}
