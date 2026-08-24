'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Webhook,
  Plus,
  Trash2,
  Loader2,
  AlertTriangle,
  CheckCircle2,
  PlayCircle,
  Power,
  KeyRound,
} from 'lucide-react';
import { ModalShell, CopyField } from './_shell';
import { WEBHOOK_EVENTS } from '@/lib/integrations/webhook-events';

interface WebhookSub {
  id: string;
  url: string;
  events: string[];
  // secret so vem na resposta da CRIACAO (POST). GET nunca retorna.
  secret?: string;
  active: boolean;
  last_delivery_at: string | null;
  last_delivery_status: string | null;
  created_at: string;
}

interface Props {
  initialWebhooks: WebhookSub[];
  onClose: () => void;
}

export function WebhooksModal({ initialWebhooks, onClose }: Props) {
  const router = useRouter();
  const [webhooks, setWebhooks] = useState<WebhookSub[]>(initialWebhooks);
  const [creating, setCreating] = useState(false);
  const [url, setUrl] = useState('');
  const [events, setEvents] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showSecret, setShowSecret] = useState<string | null>(null);
  const [secretNotice, setSecretNotice] = useState<'created' | 'rotated' | null>(null);
  const [testing, setTesting] = useState<string | null>(null);
  const [rotatingSecret, setRotatingSecret] = useState<string | null>(null);
  const [testResult, setTestResult] = useState<{
    id: string;
    ok: boolean;
    status: number | null;
    error: string | null;
  } | null>(null);

  async function refresh() {
    const res = await fetch('/api/integrations/webhooks');
    const json = (await res.json()) as { subscriptions: WebhookSub[] };
    setWebhooks(json.subscriptions ?? []);
  }

  async function handleCreate() {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch('/api/integrations/webhooks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url, events }),
      });
      const json = (await res.json()) as { subscription?: WebhookSub; error?: string };
      if (!res.ok) {
        setError(json.error ?? 'Erro ao criar webhook.');
        return;
      }
      if (json.subscription) {
        // Secret so existe nessa resposta — guardamos no state e descartamos
        // antes de adicionar na lista renderizada.
        if (json.subscription.secret) {
          setShowSecret(json.subscription.secret);
          setSecretNotice('created');
        }
        const { secret: _omit, ...withoutSecret } = json.subscription;
        void _omit;
        setWebhooks([withoutSecret, ...webhooks]);
      }
      setUrl('');
      setEvents([]);
      setCreating(false);
      router.refresh();
    } catch {
      setError('Erro de rede.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Excluir esse webhook? Você para de receber eventos imediatamente.')) return;
    setError(null);
    try {
      const res = await fetch(`/api/integrations/webhooks/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setWebhooks(webhooks.filter((w) => w.id !== id));
        router.refresh();
      } else {
        const json = await res.json().catch(() => ({}));
        setError(json.error ?? 'Falha ao excluir webhook.');
      }
    } catch {
      setError('Erro de rede ao excluir.');
    }
  }

  async function handleToggle(w: WebhookSub) {
    setError(null);
    try {
      const res = await fetch(`/api/integrations/webhooks/${w.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ active: !w.active }),
      });
      if (res.ok) {
        setWebhooks(webhooks.map((x) => (x.id === w.id ? { ...x, active: !w.active } : x)));
      } else {
        const json = await res.json().catch(() => ({}));
        setError(json.error ?? 'Falha ao alterar status do webhook.');
      }
    } catch {
      setError('Erro de rede ao alterar status.');
    }
  }

  async function handleRotateSecret(id: string) {
    if (!confirm('Rotacionar o secret deste webhook? O secret antigo para de validar imediatamente.')) return;
    setRotatingSecret(id);
    setError(null);
    try {
      const res = await fetch(`/api/integrations/webhooks/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rotate_secret: true }),
      });
      const json = (await res.json().catch(() => ({}))) as { secret?: string; error?: string };
      if (!res.ok || !json.secret) {
        setError(json.error ?? 'Falha ao rotacionar secret.');
        return;
      }
      setShowSecret(json.secret);
      setSecretNotice('rotated');
      await refresh();
      router.refresh();
    } catch {
      setError('Erro de rede ao rotacionar secret.');
    } finally {
      setRotatingSecret(null);
    }
  }

  async function handleTest(id: string) {
    setTesting(id);
    setTestResult(null);
    try {
      const res = await fetch(`/api/integrations/webhooks/${id}/test`, { method: 'POST' });
      const json = (await res.json()) as {
        status: string;
        http_status: number | null;
        error: string | null;
      };
      setTestResult({
        id,
        ok: json.status === 'success',
        status: json.http_status,
        error: json.error,
      });
      await refresh();
    } finally {
      setTesting(null);
    }
  }

  return (
    <ModalShell
      title="Webhooks"
      subtitle="Receba eventos do Apexy em qualquer URL — n8n, Make, Zapier ou seu backend."
      onClose={onClose}
      size="lg"
      footer={
        !creating && !showSecret ? (
          <>
            <button onClick={onClose} className="btn-secondary px-4 py-2 text-sm">
              Fechar
            </button>
            <button
              onClick={() => setCreating(true)}
              className="btn-primary w-auto px-4 py-2 text-sm inline-flex items-center gap-1.5"
            >
              <Plus size={12} /> Novo webhook
            </button>
          </>
        ) : (
          <button
            onClick={() => {
              setCreating(false);
              setShowSecret(null);
              setSecretNotice(null);
              setError(null);
            }}
            className="btn-secondary px-4 py-2 text-sm"
          >
            Voltar pra lista
          </button>
        )
      }
    >
      {showSecret && (
        <section className="bg-brand-primary/5 border border-brand-primary/30 rounded-input p-4 space-y-3">
          <div className="flex items-start gap-3">
            <CheckCircle2 size={16} className="text-brand-primary shrink-0 mt-0.5" />
            <div>
              <p className="text-[13px] font-semibold text-text-primary">
                {secretNotice === 'rotated' ? 'Secret rotacionado' : 'Webhook criado'}
              </p>
              <p className="text-[12px] text-text-muted mt-0.5">
                Use este secret pra validar assinatura HMAC-SHA256. Ele nao sera exibido novamente. Cabecalho:{' '}
                <code className="bg-[var(--material-control)] px-1 rounded">
                  X-Apexy-Signature: t=&lt;ts&gt;,v1=&lt;sig&gt;
                </code>
              </p>
            </div>
          </div>
          <CopyField label="Signing secret" value={showSecret} />
        </section>
      )}

      {creating && !showSecret && (
        <section className="space-y-4">
          <div className="space-y-1.5">
            <span className="label-eyebrow block">URL de destino (HTTPS)</span>
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://seu-servidor.com/webhooks/apexy"
              autoFocus
              className="w-full bg-[var(--material-control)] border border-[var(--color-border)] rounded-input px-3 py-2 text-sm text-text-primary outline-none focus:border-brand-primary/40 font-mono"
            />
            <p className="text-[11px] text-text-faint">
              Deve retornar 2xx em até 10s. Entregas falhas ficam no log.
            </p>
          </div>

          <div className="space-y-1.5">
            <span className="label-eyebrow block">Eventos a escutar</span>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5">
              {WEBHOOK_EVENTS.map((e) => (
                <label
                  key={e.value}
                  className="flex items-center gap-2 p-2 rounded-input border border-[var(--color-border)] cursor-pointer hover:border-[var(--color-border-mid)]"
                >
                  <input
                    type="checkbox"
                    checked={events.includes(e.value)}
                    onChange={(evt) => {
                      if (evt.target.checked) setEvents([...events, e.value]);
                      else setEvents(events.filter((x) => x !== e.value));
                    }}
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-[12px] font-mono text-text-primary truncate">{e.value}</p>
                    <p className="text-[10.5px] text-text-muted truncate">{e.label}</p>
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
            disabled={saving || !url.trim() || events.length === 0}
            className="btn-primary w-auto px-4 py-2 text-sm inline-flex items-center gap-1.5 disabled:opacity-50"
          >
            {saving ? <Loader2 size={12} className="animate-spin" /> : <Webhook size={12} />}
            {saving ? 'Criando…' : 'Criar webhook'}
          </button>
        </section>
      )}

      {!creating && !showSecret && (
        <section className="space-y-2">
          {webhooks.length === 0 ? (
            <div className="text-center py-8">
              <Webhook size={28} className="mx-auto text-text-faint mb-2" />
              <p className="text-[13px] text-text-muted">
                Nenhum webhook configurado. Crie um pra começar a receber eventos.
              </p>
            </div>
          ) : (
            webhooks.map((w) => (
              <div key={w.id} className="p-3 rounded-input border border-[var(--color-border)] space-y-2">
                <div className="flex items-start gap-3">
                  <div className="size-8 rounded-input bg-[var(--material-control)] grid place-items-center shrink-0">
                    <Webhook size={14} className={w.active ? 'text-brand-primary' : 'text-text-faint'} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[12.5px] font-mono text-text-primary truncate">{w.url}</p>
                    <div className="flex items-center gap-2 flex-wrap mt-0.5">
                      <span className="text-[10px] text-text-muted">
                        {w.events.length} {w.events.length === 1 ? 'evento' : 'eventos'}
                      </span>
                      {w.last_delivery_at && (
                        <span
                          className={`text-[10px] ${
                            w.last_delivery_status === 'success' ? 'text-brand-primary' : 'text-danger'
                          }`}
                        >
                          • última {w.last_delivery_status === 'success' ? '✓' : '✗'}{' '}
                          {new Date(w.last_delivery_at).toLocaleString('pt-BR', {
                            day: '2-digit',
                            month: '2-digit',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => handleTest(w.id)}
                      disabled={testing === w.id}
                      className="size-8 grid place-items-center rounded-input text-text-muted hover:bg-[var(--material-control)] hover:text-text-primary transition-colors disabled:opacity-50"
                      title="Disparar test.ping"
                    >
                      {testing === w.id ? (
                        <Loader2 size={14} className="animate-spin" />
                      ) : (
                        <PlayCircle size={14} />
                      )}
                    </button>
                    <button
                      onClick={() => handleRotateSecret(w.id)}
                      disabled={rotatingSecret === w.id}
                      className="size-8 grid place-items-center rounded-input text-text-muted hover:bg-[var(--material-control)] hover:text-text-primary transition-colors disabled:opacity-50"
                      title="Rotacionar secret"
                    >
                      {rotatingSecret === w.id ? (
                        <Loader2 size={14} className="animate-spin" />
                      ) : (
                        <KeyRound size={14} />
                      )}
                    </button>
                    <button
                      onClick={() => handleToggle(w)}
                      className={`size-8 grid place-items-center rounded-input hover:bg-[var(--material-control)] transition-colors ${
                        w.active ? 'text-brand-primary' : 'text-text-faint'
                      }`}
                      title={w.active ? 'Desativar' : 'Ativar'}
                    >
                      <Power size={14} />
                    </button>
                    <button
                      onClick={() => handleDelete(w.id)}
                      className="size-8 grid place-items-center rounded-input text-danger hover:bg-danger/10 transition-colors"
                      title="Excluir"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                {testResult?.id === w.id && (
                  <div
                    className={`text-[11px] px-2.5 py-1.5 rounded-input ${
                      testResult.ok
                        ? 'bg-brand-primary/10 text-brand-primary'
                        : 'bg-danger/10 text-danger'
                    }`}
                  >
                    {testResult.ok
                      ? `✓ Teste OK (HTTP ${testResult.status})`
                      : `✗ Falhou: ${testResult.error ?? 'erro desconhecido'}`}
                  </div>
                )}
              </div>
            ))
          )}
        </section>
      )}

      <section className="bg-[var(--material-card)] rounded-input p-4 mt-2">
        <p className="text-[11.5px] text-text-muted">
          <strong className="text-text-primary">Validação HMAC:</strong> calcule
          HMAC-SHA256(secret, &quot;timestamp.body&quot;) e compare com a parte v1
          do header. Diferença maior que 5min = possível replay attack.
        </p>
      </section>
    </ModalShell>
  );
}
