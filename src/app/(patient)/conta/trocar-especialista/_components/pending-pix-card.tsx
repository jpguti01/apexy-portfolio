'use client';

import { useTransition, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Copy, Loader2, X, RefreshCw } from 'lucide-react';
import { cancelPendingChange } from '../_actions';

interface Props {
  brCode: string;
  /** PNG data URL gerado server-side pela lib qrcode (sem dep externa). */
  qrDataUrl: string;
  pendingDoctorName: string | null;
  currentDoctorName: string;
}

export function PendingPixCard({ brCode, qrDataUrl, pendingDoctorName, currentDoctorName }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleCopy() {
    navigator.clipboard.writeText(brCode).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  function handleCancel() {
    if (!confirm('Cancelar a troca pendente? Você poderá iniciar outra troca depois.')) return;
    setError(null);
    startTransition(async () => {
      const result = await cancelPendingChange();
      if (!result.ok) {
        setError(result.error ?? 'Falha ao cancelar');
        return;
      }
      router.refresh();
    });
  }

  return (
    <div className="bg-[var(--color-bg2)] border border-purple-500/30 rounded-cardLg p-6 space-y-4">
      <div>
        <p className="font-syne text-lg font-extrabold text-text-primary">
          Pague a taxa pra confirmar a troca
        </p>
        <p className="text-sm text-text-muted mt-1">
          {pendingDoctorName
            ? <>Após o pagamento, <strong className="text-text-primary">{pendingDoctorName}</strong> assume seu acompanhamento automaticamente.</>
            : <>Após o pagamento, o novo especialista assume seu acompanhamento automaticamente.</>}
        </p>
        <p className="text-[11px] text-text-muted mt-1">
          Trocando de <strong className="text-text-primary">{currentDoctorName}</strong>
          {pendingDoctorName && <> pra <strong className="text-text-primary">{pendingDoctorName}</strong></>}.
        </p>
      </div>

      <div className="bg-white p-4 rounded-card flex items-center justify-center">
        {qrDataUrl ? (

          <img src={qrDataUrl} alt="QR Code PIX" className="w-56 h-56" />
        ) : (
          <p className="text-sm text-gray-600">QR indisponível — use o copia e cola abaixo.</p>
        )}
      </div>

      <div>
        <p className="text-[10px] uppercase tracking-widest font-bold text-text-muted mb-1.5">
          Copia e cola
        </p>
        <div className="flex gap-2">
          <input
            readOnly
            value={brCode}
            className="flex-1 bg-[var(--material-control)] border border-[var(--color-border)] rounded-input px-3 py-2.5 text-xs text-text-primary font-mono outline-none"
          />
          <button
            type="button"
            onClick={handleCopy}
            className="px-3 rounded-input bg-purple-500 text-app-bg font-syne text-xs font-bold hover:opacity-90 inline-flex items-center gap-1"
            aria-label="Copiar"
          >
            <Copy size={12} /> {copied ? 'Copiado!' : 'Copiar'}
          </button>
        </div>
      </div>

      <p className="text-[11px] text-text-faint">
        PIX expira em até 30 minutos. Confirmação automática após pagamento.
      </p>

      <div className="pt-2 border-t border-[var(--color-hairline)] flex flex-col sm:flex-row gap-2 sm:items-center justify-between">
        <button
          type="button"
          onClick={() => router.refresh()}
          className="text-xs text-text-muted hover:text-text-primary inline-flex items-center gap-1.5 transition-colors"
        >
          <RefreshCw size={12} /> Já paguei — atualizar
        </button>
        <button
          type="button"
          onClick={handleCancel}
          disabled={pending}
          className="text-xs text-red-400 hover:text-red-300 inline-flex items-center gap-1.5 disabled:opacity-50 transition-colors"
        >
          {pending ? <Loader2 size={12} className="animate-spin" /> : <X size={12} />}
          Cancelar troca
        </button>
      </div>

      {error && (
        <p className="text-xs text-red-300 bg-red-500/10 border border-red-500/30 rounded-input px-3 py-2">
          {error}
        </p>
      )}
    </div>
  );
}

export function CancelPendingButton() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handle() {
    if (!confirm('Cancelar a troca agendada?')) return;
    setError(null);
    startTransition(async () => {
      const result = await cancelPendingChange();
      if (!result.ok) {
        setError(result.error ?? 'Falha ao cancelar');
        return;
      }
      router.refresh();
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={handle}
        disabled={pending}
        className="inline-flex items-center gap-1.5 text-xs text-red-400 hover:text-red-300 disabled:opacity-50 transition-colors"
      >
        {pending ? <Loader2 size={12} className="animate-spin" /> : <X size={12} />}
        Cancelar troca agendada
      </button>
      {error && (
        <p className="text-xs text-red-300 mt-2">{error}</p>
      )}
    </>
  );
}
