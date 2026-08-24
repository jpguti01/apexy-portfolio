'use client';

import { useEffect, useState } from 'react';
import { Loader2, LogOut } from 'lucide-react';
import { useCriticalAction } from '../../_components/hooks/use-critical-action';
import { CriticalConfirmModal } from '../../_components/critical-confirm-modal';

interface Session {
  id: string;
  created_at: string;
  user_agent: string | null;
  ip: string | null;
  is_current: boolean;
}

export function SessionsList() {
  const [sessions, setSessions] = useState<Session[] | null>(null);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    try {
      const res = await fetch('/api/account/sessions');
      const j = await res.json();
      setSessions(j.sessions ?? []);
    } catch {
      setSessions([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, []);

  const revokeAllAction = useCriticalAction({
    title: 'Encerrar todas as outras sessões?',
    body: 'Todas as sessões em outros dispositivos serão encerradas. A sessão atual continua ativa.',
    confirmLabel: 'Encerrar todas',
    variant: 'danger',
    actionKey: 'sessions_revoke_all',
    onConfirm: async () => {
      const res = await fetch('/api/account/sessions', { method: 'DELETE' });
      if (!res.ok) throw new Error(((await res.json()) as { error?: string }).error ?? 'Erro');
      await load();
    },
  });

  async function revokeOne(id: string) {
    const res = await fetch(`/api/account/sessions/${id}`, { method: 'DELETE' });
    if (res.ok) await load();
  }

  return (
    <section className="bg-surface border border-[var(--color-border)] rounded-card p-6 space-y-4">
      <header className="flex items-end justify-between gap-4 flex-wrap">
        <div>
          <h3 className="heading-card text-sm">Sessões ativas</h3>
          <p className="text-[11px] text-text-muted mt-0.5">Onde sua conta está logada agora</p>
        </div>
        {sessions && sessions.filter((s) => !s.is_current).length > 0 && (
          <button onClick={revokeAllAction.trigger} className="text-xs text-danger hover:underline inline-flex items-center gap-1">
            <LogOut size={12} /> Encerrar todas as outras
          </button>
        )}
      </header>

      {loading ? (
        <div className="flex items-center gap-2 text-text-muted text-sm">
          <Loader2 size={14} className="animate-spin" /> Carregando…
        </div>
      ) : !sessions || sessions.length === 0 ? (
        <p className="text-sm text-text-muted">Nenhuma sessão ativa encontrada.</p>
      ) : (
        <ul className="space-y-2">
          {sessions.map((s) => (
            <li key={s.id} className="bg-[var(--material-card)] border border-[var(--color-hairline)] rounded-input px-4 py-3 flex items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-sm text-text-primary truncate">{parseUA(s.user_agent)}</p>
                <p className="text-[11px] text-text-faint mt-0.5 font-mono">
                  {s.ip ?? '—'} · desde {new Date(s.created_at).toLocaleString('pt-BR')}
                </p>
              </div>
              {s.is_current ? (
                <span className="text-[11px] text-brand-primary px-2 py-1 rounded-full bg-brand-primary-soft-10">
                  Esta sessão
                </span>
              ) : (
                <button onClick={() => void revokeOne(s.id)} className="text-xs text-danger hover:underline">
                  Encerrar
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      <CriticalConfirmModal {...revokeAllAction.modalProps} />
    </section>
  );
}

function parseUA(ua: string | null): string {
  if (!ua) return 'Dispositivo desconhecido';
  if (/iPhone|iPad/.test(ua)) return /Safari/.test(ua) ? 'iPhone · Safari' : 'iPhone';
  if (/Android/.test(ua)) return 'Android';
  if (/Macintosh/.test(ua)) return /Chrome/.test(ua) ? 'Mac · Chrome' : /Safari/.test(ua) ? 'Mac · Safari' : 'Mac';
  if (/Windows/.test(ua)) return /Edge/.test(ua) ? 'Windows · Edge' : /Chrome/.test(ua) ? 'Windows · Chrome' : 'Windows';
  if (/Linux/.test(ua)) return 'Linux';
  return ua.slice(0, 60);
}
