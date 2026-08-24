'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { KeyRound, Plus, Trash2, Loader2, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { ModalShell, CopyField } from './_shell';
import { TOKEN_SCOPES, type TokenScope } from '@/lib/integrations/tokens';

interface Token {
  id: string;
  name: string;
  prefix: string;
  scopes: string[];
  last_used_at: string | null;
  created_at: string;
}

interface Props {
  initialTokens: Token[];
  onClose: () => void;
}

export function TokensModal({ initialTokens, onClose }: Props) {
  const router = useRouter();
  const [tokens, setTokens] = useState<Token[]>(initialTokens);
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [scopes, setScopes] = useState<TokenScope[]>(['read']);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [newToken, setNewToken] = useState<string | null>(null);

  async function handleCreate() {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch('/api/integrations/tokens', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, scopes }),
      });
      const json = (await res.json()) as { token?: string; error?: string };
      if (!res.ok) {
        setError(json.error ?? 'Erro ao criar token.');
        return;
      }
      setNewToken(json.token ?? null);
      setName('');
      setScopes(['read']);
      router.refresh();
      // Re-fetch list
      const listRes = await fetch('/api/integrations/tokens');
      const listJson = (await listRes.json()) as { tokens: Token[] };
      setTokens(listJson.tokens);
    } catch {
      setError('Erro de rede.');
    } finally {
      setSaving(false);
    }
  }

  async function handleRevoke(id: string) {
    if (!confirm('Revogar este token? Aplicações que usam ele param de funcionar imediatamente.')) {
      return;
    }
    setError(null);
    try {
      const res = await fetch(`/api/integrations/tokens/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setTokens(tokens.filter((t) => t.id !== id));
        router.refresh();
      } else {
        const json = await res.json().catch(() => ({}));
        setError(json.error ?? 'Falha ao revogar token.');
      }
    } catch {
      setError('Erro de rede ao revogar.');
    }
  }

  return (
    <ModalShell
      title="API Tokens"
      subtitle="Tokens de acesso pessoal pra integrar o Apexy com qualquer sistema."
      onClose={onClose}
      size="lg"
      footer={
        !creating && !newToken ? (
          <>
            <button onClick={onClose} className="btn-secondary px-4 py-2 text-sm">
              Fechar
            </button>
            <button
              onClick={() => setCreating(true)}
              className="btn-primary w-auto px-4 py-2 text-sm inline-flex items-center gap-1.5"
            >
              <Plus size={12} /> Novo token
            </button>
          </>
        ) : (
          <button
            onClick={() => {
              setCreating(false);
              setNewToken(null);
              setError(null);
            }}
            className="btn-secondary px-4 py-2 text-sm"
          >
            Voltar pra lista
          </button>
        )
      }
    >
      {newToken && (
        <section className="bg-brand-primary/5 border border-brand-primary/30 rounded-input p-4 space-y-3">
          <div className="flex items-start gap-3">
            <CheckCircle2 size={16} className="text-brand-primary shrink-0 mt-0.5" />
            <div>
              <p className="text-[13px] font-semibold text-text-primary">
                Token criado! Copie agora — esta é a única vez que vai aparecer.
              </p>
              <p className="text-[12px] text-text-muted mt-0.5">
                Guarde em local seguro (gerenciador de senhas, variável de ambiente).
                Se perder, gere um novo.
              </p>
            </div>
          </div>
          <CopyField value={newToken} />
        </section>
      )}

      {creating && !newToken && (
        <section className="space-y-4">
          <div className="space-y-1.5">
            <span className="label-eyebrow block">Nome (descritivo)</span>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="ex: Integração n8n, App mobile próprio…"
              maxLength={60}
              autoFocus
              className="w-full bg-[var(--material-control)] border border-[var(--color-border)] rounded-input px-3 py-2 text-sm text-text-primary outline-none focus:border-brand-primary/40"
            />
          </div>

          <div className="space-y-1.5">
            <span className="label-eyebrow block">Permissões (scopes)</span>
            <div className="space-y-1.5">
              {TOKEN_SCOPES.map((s) => (
                <label
                  key={s.value}
                  className="flex items-start gap-2 p-3 rounded-input border border-[var(--color-border)] cursor-pointer hover:border-[var(--color-border-mid)]"
                >
                  <input
                    type="checkbox"
                    checked={scopes.includes(s.value)}
                    onChange={(e) => {
                      if (e.target.checked) setScopes([...scopes, s.value]);
                      else setScopes(scopes.filter((x) => x !== s.value));
                    }}
                    className="mt-0.5"
                  />
                  <div>
                    <p className="text-[13px] font-medium text-text-primary">{s.label}</p>
                    <p className="text-[11.5px] text-text-muted">{s.description}</p>
                  </div>
                </label>
              ))}
            </div>
          </div>

          {error && (
            <p className="text-[12px] text-danger flex items-center gap-1.5">
              <AlertTriangle size={12} /> {error}
            </p>
          )}

          <button
            onClick={handleCreate}
            disabled={saving || !name.trim() || scopes.length === 0}
            className="btn-primary w-auto px-4 py-2 text-sm inline-flex items-center gap-1.5 disabled:opacity-50"
          >
            {saving ? <Loader2 size={12} className="animate-spin" /> : <KeyRound size={12} />}
            {saving ? 'Gerando…' : 'Gerar token'}
          </button>
        </section>
      )}

      {!creating && !newToken && (
        <section className="space-y-2">
          {tokens.length === 0 ? (
            <div className="text-center py-8">
              <KeyRound size={28} className="mx-auto text-text-faint mb-2" />
              <p className="text-[13px] text-text-muted">
                Nenhum token criado ainda. Clique em <strong>Novo token</strong> abaixo
                pra começar.
              </p>
            </div>
          ) : (
            tokens.map((t) => (
              <div
                key={t.id}
                className="flex items-center gap-3 p-3 rounded-input border border-[var(--color-border)]"
              >
                <KeyRound size={14} className="text-text-muted shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-[13px] font-medium text-text-primary truncate">{t.name}</p>
                  <p className="text-[11px] text-text-muted font-mono">
                    apx_{t.prefix}…
                    <span className="ml-2 text-text-faint">
                      {t.scopes.join(', ')} ·{' '}
                      {t.last_used_at
                        ? `usado ${new Date(t.last_used_at).toLocaleDateString('pt-BR')}`
                        : 'nunca usado'}
                    </span>
                  </p>
                </div>
                <button
                  onClick={() => handleRevoke(t.id)}
                  className="size-8 grid place-items-center rounded-input text-danger hover:bg-danger/10 transition-colors"
                  aria-label="Revogar token"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))
          )}
        </section>
      )}

      <section className="bg-[var(--material-card)] rounded-input p-4 mt-2">
        <p className="text-[11.5px] text-text-muted">
          <strong className="text-text-primary">Como usar:</strong> envie o header{' '}
          <code className="bg-[var(--material-control)] px-1 rounded">
            Authorization: Bearer apx_…
          </code>{' '}
          em requests pra <code className="bg-[var(--material-control)] px-1 rounded">/api/v1/*</code>.
          Combine tokens com webhooks para espelhar eventos do Apexy no seu CRM, BI ou automação própria.
        </p>
      </section>
    </ModalShell>
  );
}
