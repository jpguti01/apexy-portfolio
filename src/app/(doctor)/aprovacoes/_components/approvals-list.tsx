'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  Banknote,
  Bot,
  Check,
  Clock,
  Edit3,
  HeartHandshake,
  LineChart,
  Loader2,
  ClipboardList,
  Megaphone,
  Radar,
  ListChecks,
  X,
  type LucideIcon,
} from 'lucide-react';
import { ApexyIconBadge, type ApexyIconTone } from '@/components/brand/apexy-icon-badge';
import type { PendingApproval } from '@/lib/agents/approvals';

type Props = {
  approvals: PendingApproval[];
  templateLabels: Record<string, { label: string }>;
};

const TEMPLATE_ICON_META: Record<string, { icon: LucideIcon; tone: ApexyIconTone }> = {
  cobranca_educada: { icon: Banknote, tone: 'orange' },
  reengajamento: { icon: HeartHandshake, tone: 'lime' },
  rascunho_plano: { icon: ClipboardList, tone: 'purple' },
  analise_adesao: { icon: LineChart, tone: 'gold' },
  radar_oportunidade: { icon: Radar, tone: 'lime' },
  campanhas_inteligentes: { icon: Megaphone, tone: 'orange' },
  copiloto_aprovacoes: { icon: ListChecks, tone: 'purple' },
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

function expiresIn(iso: string): string {
  const diff = new Date(iso).getTime() - Date.now();
  const days = Math.floor(diff / 86_400_000);
  if (days < 0) return 'expirado';
  if (days === 0) return 'hoje';
  return `${days}d`;
}

export function ApprovalsList({ approvals, templateLabels }: Props) {
  const router = useRouter();
  const [items, setItems] = useState<PendingApproval[]>(approvals);
  const [editing, setEditing] = useState<string | null>(null);
  const [editText, setEditText] = useState<string>('');
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  useEffect(() => {
    setItems(approvals);
  }, [approvals]);

  async function callAction(id: string, action: 'approve' | 'reject', extra: Record<string, unknown> = {}) {
    setBusy(id);
    setError(null);
    setInfo(null);
    const approval = items.find((item) => item.id === id);
    if (approval?.is_demo || id.startsWith('demo-')) {
      setItems((current) => current.filter((item) => item.id !== id));
      setInfo(action === 'approve'
        ? 'Simulação aprovada nesta conta demo.'
        : 'Simulação recusada nesta conta demo.');
      setBusy(null);
      setEditing(null);
      setEditText('');
      return;
    }
    try {
      const res = await fetch(`/api/agents/approvals/${id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, ...extra }),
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
      {info && (
        <p className="rounded-xl bg-brand-primary/10 border border-brand-primary/25 p-3 text-sm text-brand-primary inline-flex items-center gap-2">
          <Check className="size-4" /> {info}
        </p>
      )}
      {items.map((a) => {
        const label = templateLabels[a.template_kind] ?? { label: a.template_kind };
        const meta = TEMPLATE_ICON_META[a.template_kind] ?? { icon: Bot, tone: 'slate' as const };
        const isEditing = editing === a.id;
        const isBusy = busy === a.id;
        return (
          <article
            key={a.id}
            className="rounded-2xl bg-[var(--material-card,rgba(255,255,255,0.03))] border border-[var(--color-border,rgba(255,255,255,0.1))] p-4 space-y-3"
          >
            <header className="flex items-start justify-between gap-3 flex-wrap">
              <div className="space-y-1 min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs uppercase tracking-wider text-text-muted font-semibold inline-flex items-center gap-1.5">
                    <ApexyIconBadge icon={meta.icon} tone={meta.tone} size="xs" active />
                    {label.label}
                  </span>
                  {a.patient_name && (
                    <>
                      <span className="text-text-muted">·</span>
                      <span className="text-xs font-medium">{a.patient_name}</span>
                    </>
                  )}
                  {a.is_demo && (
                    <span className="rounded-full border border-brand-primary/25 bg-brand-primary/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-brand-primary">
                      Demo
                    </span>
                  )}
                </div>
                {a.context_summary && (
                  <p className="text-xs text-text-muted italic">{a.context_summary}</p>
                )}
              </div>
              <div className="text-[10px] text-text-muted whitespace-nowrap flex items-center gap-2">
                <Clock className="size-3" /> {timeAgo(a.created_at)} · expira em {expiresIn(a.expires_at)}
              </div>
            </header>

            {isEditing ? (
              <textarea
                value={editText}
                onChange={(e) => setEditText(e.target.value)}
                rows={6}
                className="w-full rounded-xl bg-white/[0.02] border border-brand-primary/30 p-3 text-sm font-mono outline-none focus:border-brand-primary"
              />
            ) : (
              <pre className="rounded-xl bg-white/[0.02] border border-white/[0.04] p-3 text-sm whitespace-pre-wrap font-sans">
                {a.draft_text ?? '(sem texto)'}
              </pre>
            )}

            <footer className="flex items-center gap-2 flex-wrap">
              {isEditing ? (
                <>
                  <button
                    disabled={isBusy || !editText.trim()}
                    onClick={() => callAction(a.id, 'approve', { editedText: editText })}
                    className="rounded-full bg-brand-primary text-black px-4 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-40"
                  >
                    {isBusy && <Loader2 className="size-3 animate-spin" />}
                    Salvar edição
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
                    onClick={() => callAction(a.id, 'approve')}
                    className="rounded-full bg-brand-primary text-black px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-40"
                  >
                    {isBusy ? <Loader2 className="size-3 animate-spin" /> : <Check className="size-3" />}
                    Aprovar
                  </button>
                  <button
                    disabled={isBusy}
                    onClick={() => { setEditing(a.id); setEditText(a.draft_text ?? ''); }}
                    className="rounded-full bg-white/5 border border-white/10 px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-40"
                  >
                    <Edit3 className="size-3" />
                    Editar
                  </button>
                  <button
                    disabled={isBusy}
                    onClick={() => {
                      const reason = window.prompt('Motivo (opcional):') ?? undefined;
                      callAction(a.id, 'reject', { reason });
                    }}
                    className="rounded-full bg-red-500/10 border border-red-400/30 text-red-400 px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-40"
                  >
                    <X className="size-3" />
                    Recusar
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
