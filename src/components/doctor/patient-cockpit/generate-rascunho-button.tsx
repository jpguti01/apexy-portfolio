'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { AlertTriangle, Sparkles, Loader2, Check, X, ExternalLink, Crown } from 'lucide-react';

interface Props {
  patientId: string;
  patientName: string;
}

type GenState =
  | { kind: 'idle' }
  | { kind: 'generating' }
  | { kind: 'success'; approvalId: string; targetKcal: number; mealsCount: number }
  | { kind: 'premium_required' }
  | { kind: 'error'; message: string };

export function GenerateRascunhoButton({ patientId, patientName }: Props) {
  const router = useRouter();
  const [state, setState] = useState<GenState>({ kind: 'idle' });
  const [modalOpen, setModalOpen] = useState(false);

  async function generate() {
    setState({ kind: 'generating' });
    try {
      const res = await fetch('/api/agents/rascunho-plano', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ patient_id: patientId }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 402 || data.error === 'premium_subscription_required') {
          setState({ kind: 'premium_required' });
          return;
        }
        setState({ kind: 'error', message: data.error ?? 'Erro ao gerar' });
        return;
      }
      setState({
        kind: 'success',
        approvalId: data.approval_id,
        targetKcal: data.target_kcal,
        mealsCount: data.meals_count,
      });
      router.refresh();
    } catch (err) {
      setState({ kind: 'error', message: err instanceof Error ? err.message : 'erro de rede' });
    }
  }

  function close() {
    setModalOpen(false);
    setTimeout(() => setState({ kind: 'idle' }), 200); // reset state after fade
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setModalOpen(true)}
        className="inline-flex items-center gap-1.5 bg-[var(--material-control)] border border-[var(--color-border)] text-text-primary text-xs font-medium rounded-input px-3 py-1.5 hover:border-brand-primary/40 transition-colors"
        title="Gerar rascunho de plano alimentar com Apex IA"
      >
        <Sparkles size={12} className="text-brand-primary" />
        Rascunho com Apex
      </button>

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget && state.kind !== 'generating') close();
          }}
        >
          <div className="w-full max-w-md rounded-2xl bg-[var(--material-card,#1a1a1f)] border border-[var(--color-border,rgba(255,255,255,0.1))] shadow-2xl p-5 space-y-4">
            <header className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <h3 className="font-syne text-lg font-bold flex items-center gap-2">
                  <Sparkles className="size-5 text-brand-primary" />
                  Gerar rascunho com Apex
                </h3>
                <p className="text-xs text-text-muted">
                  Apex usa o perfil de <span className="font-medium text-text-primary">{patientName}</span> (idade, peso, altura, objetivo, restrições) pra gerar plano com macros calculados via Mifflin-St Jeor.
                </p>
              </div>
              <button
                onClick={close}
                disabled={state.kind === 'generating'}
                className="rounded-full p-1.5 hover:bg-white/5 text-text-muted disabled:opacity-40"
                aria-label="Fechar"
              >
                <X className="size-4" />
              </button>
            </header>

            {/* Idle */}
            {state.kind === 'idle' && (
              <div className="space-y-3">
                <ul className="space-y-1.5 text-xs text-text-muted">
                  <li className="flex items-start gap-1.5">
                    <span className="text-brand-primary mt-0.5">•</span>
                    <span>4-5 refeições com itens BR reais + qty em gramas</span>
                  </li>
                  <li className="flex items-start gap-1.5">
                    <span className="text-brand-primary mt-0.5">•</span>
                    <span>Macros target (kcal/proteína/carbo/gordura) por objetivo</span>
                  </li>
                  <li className="flex items-start gap-1.5">
                    <span className="text-brand-primary mt-0.5">•</span>
                    <span>Vai pra fila de <em>Aprovações</em> — você revisa antes de enviar</span>
                  </li>
                  <li className="flex items-start gap-1.5">
                    <span className="text-brand-primary mt-0.5">•</span>
                    <span>Após aprovado, PDF é enviado automático no WhatsApp do paciente</span>
                  </li>
                </ul>
                <p className="text-[10px] text-text-muted italic">
                  Rascunho não é prescrição. Você sempre revisa antes de enviar.
                </p>
                <button
                  onClick={generate}
                  className="w-full rounded-full bg-brand-primary text-black px-4 py-3 text-sm font-semibold inline-flex items-center justify-center gap-2 hover:opacity-90 transition-opacity"
                >
                  <Sparkles className="size-4" />
                  Gerar rascunho agora
                </button>
              </div>
            )}

            {/* Generating */}
            {state.kind === 'generating' && (
              <div className="py-8 flex flex-col items-center justify-center gap-3">
                <Loader2 className="size-8 animate-spin text-brand-primary" />
                <p className="text-sm text-text-muted">
                  Apex pensando... 5-15s
                </p>
              </div>
            )}

            {/* Success */}
            {state.kind === 'success' && (
              <div className="space-y-3">
                <div className="rounded-xl bg-brand-primary/10 border border-brand-primary/30 p-4 text-center space-y-2">
                  <Check className="size-8 text-brand-primary mx-auto" />
                  <p className="text-sm font-semibold">
                    Rascunho criado!
                  </p>
                  <p className="text-xs text-text-muted">
                    <span className="font-mono">{state.targetKcal} kcal/dia</span> ·{' '}
                    <span className="font-mono">{state.mealsCount} refeições</span>
                  </p>
                </div>
                <p className="text-xs text-text-muted text-center">
                  Vá pra fila revisar, editar se quiser, e aprovar pra envio automático.
                </p>
                <Link
                  href="/aprovacoes"
                  className="w-full rounded-full bg-brand-primary text-black px-4 py-3 text-sm font-semibold inline-flex items-center justify-center gap-2"
                >
                  Ir pra Aprovações
                  <ExternalLink className="size-3.5" />
                </Link>
              </div>
            )}

            {/* Premium required */}
            {state.kind === 'premium_required' && (
              <div className="space-y-3">
                <div className="rounded-xl bg-amber-400/10 border border-amber-400/30 p-4 space-y-2">
                  <Crown className="size-6 text-amber-400" />
                  <p className="text-sm font-semibold">Recurso premium</p>
                  <p className="text-xs text-text-muted">
                    Rascunho via Apex faz parte do <strong>Apex Assistente</strong> (R$199/mês). Inclui também os agentes <em>Cobrança Educada</em>, <em>Reengajamento</em> e <em>Análise de Adesão</em>.
                  </p>
                </div>
                <Link
                  href="/loja-agentes"
                  className="w-full rounded-full bg-amber-400 text-black px-4 py-3 text-sm font-semibold inline-flex items-center justify-center gap-2"
                >
                  <Crown className="size-4" />
                  Ativar Assistente
                </Link>
              </div>
            )}

            {/* Error */}
            {state.kind === 'error' && (
              <div className="space-y-3">
                <div className="flex items-start gap-2 rounded-xl bg-red-400/10 border border-red-400/30 p-3 text-sm text-red-400">
                  <AlertTriangle className="mt-0.5 size-4 shrink-0" />
                  <span>{state.message}</span>
                </div>
                <button
                  onClick={generate}
                  className="w-full rounded-full bg-white/5 border border-white/10 px-4 py-2.5 text-sm font-semibold"
                >
                  Tentar de novo
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
