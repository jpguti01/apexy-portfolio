"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

interface Props {
  appointmentId: string;
  status: string;
  amount: number;
  paymentMethod: string;
  brCode: string;
  brCodeBase64: string;
  checkoutUrl: string | null;
}

const REDIRECT_AFTER_PAID_MS = 4000; // 4s pro user ler "Pagamento confirmado"

export function PixCheckout({
  appointmentId,
  status: initialStatus,
  amount,
  paymentMethod,
  brCode,
  brCodeBase64,
  checkoutUrl,
}: Props) {
  const router = useRouter();
  const [status, setStatus] = useState(initialStatus);
  const [copied, setCopied] = useState(false);
  const [redirectIn, setRedirectIn] = useState(REDIRECT_AFTER_PAID_MS / 1000);

  // Polling: paciente paga no banco, webhook atualiza payments.status no DB.
  // Sem websocket, polling a cada 5s é simples e suficiente pra UX.
  useEffect(() => {
    if (status === "paid" || status === "cancelled") return;
    const t = setInterval(async () => {
      const res = await fetch(`/api/payments/status?appointment_id=${appointmentId}`);
      if (!res.ok) return;
      const json = (await res.json()) as { status?: string };
      if (json.status && json.status !== status) setStatus(json.status);
    }, 5000);
    return () => clearInterval(t);
  }, [appointmentId, status]);

  // Auto-redirect quando virar paid: mostra contador de 4 segundos depois manda pra /hoje.
  useEffect(() => {
    if (status !== "paid") return;
    const tick = setInterval(() => {
      setRedirectIn((s) => (s > 1 ? s - 1 : 0));
    }, 1000);
    const redirect = setTimeout(() => {
      router.push("/hoje");
    }, REDIRECT_AFTER_PAID_MS);
    return () => {
      clearInterval(tick);
      clearTimeout(redirect);
    };
  }, [status, router]);

  async function copyBrCode() {
    await navigator.clipboard.writeText(brCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  if (status === "paid") {
    return (
      <div className="rounded-cardLg border border-brand-primary-soft-30 bg-brand-primary-soft-10 p-8 text-center">
        <div className="mx-auto w-14 h-14 rounded-full bg-brand-primary text-on-primary flex items-center justify-center mb-3">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="20 6 9 17 4 12" />
          </svg>
        </div>
        <p className="font-syne text-lg font-extrabold text-text-primary">Pagamento confirmado!</p>
        <p className="text-sm text-text-muted mt-2">Sua consulta está confirmada. Você receberá lembretes no WhatsApp.</p>
        <p className="text-xs text-text-muted mt-6">Redirecionando em {redirectIn}s...</p>
        <Link href="/hoje" className="inline-block mt-2 text-xs text-brand-primary hover:underline font-semibold">Ir agora</Link>
      </div>
    );
  }

  if (status === "cancelled") {
    return (
      <div className="rounded-cardLg border border-red-500/30 bg-red-500/10 p-8 text-center">
        <p className="font-syne text-lg font-bold text-red-400">Cobrança cancelada</p>
        <p className="text-sm text-text-muted mt-2">Volte ao agendamento e tente novamente.</p>
      </div>
    );
  }

  if (paymentMethod === "card") {
    return (
      <div className="space-y-5">
        <div className="rounded-cardLg border border-[var(--color-border)] bg-[var(--color-bg2)] p-6 text-center">
          <p className="text-[10px] uppercase tracking-widest font-syne font-bold text-text-muted">
            Pagamento no cartao
          </p>
          <p className="text-3xl font-syne font-extrabold text-text-primary mt-2">
            R$ {amount.toFixed(2).replace(".", ",")}
          </p>
          <p className="text-xs text-text-muted mt-2">
            Finalize no checkout seguro. Esta tela atualiza quando o gateway confirmar.
          </p>
        </div>

        <div className="rounded-cardLg border border-brand-primary-soft-30 bg-brand-primary-soft-10 p-5">
          <p className="text-sm font-semibold text-text-primary">Cartao de credito</p>
          <p className="mt-1 text-xs text-text-muted">
            A Apexy nao armazena numero do cartao, CVV ou validade. O pagamento acontece no ambiente do gateway.
          </p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {["Visa", "Mastercard", "Elo", "Amex", "Hipercard"].map((brand) => (
              <span
                key={brand}
                className="rounded-full border border-[var(--color-border)] bg-[var(--color-bg)] px-2 py-1 text-[10px] font-bold uppercase tracking-[0.08em] text-text-muted"
              >
                {brand}
              </span>
            ))}
          </div>
          {checkoutUrl ? (
            <a
              href={checkoutUrl}
              className="mt-4 inline-flex w-full items-center justify-center rounded-input bg-brand-primary px-4 py-3 text-sm font-bold text-on-primary shadow-[var(--shadow-btn-primary)] transition-transform hover:-translate-y-0.5"
            >
              Abrir checkout seguro
            </a>
          ) : (
            <p className="mt-4 rounded-input border border-danger/30 bg-danger/10 px-3 py-2 text-xs text-danger">
              Link de checkout indisponivel. Solicite uma nova cobranca ao especialista.
            </p>
          )}
        </div>

        <div className="text-xs text-text-muted text-center space-y-1">
          <p>1. Abra o checkout seguro</p>
          <p>2. Escolha as parcelas disponiveis</p>
          <p>3. Confirme o pagamento</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="rounded-cardLg border border-[var(--color-border)] bg-[var(--color-bg2)] p-6 text-center">
        <p className="text-[10px] uppercase tracking-widest font-syne font-bold text-text-muted">Pagamento via PIX</p>
        <p className="text-3xl font-syne font-extrabold text-text-primary mt-2">
          R$ {amount.toFixed(2).replace(".", ",")}
        </p>
        <p className="text-xs text-text-muted mt-2">Aguardando pagamento... (esta tela atualiza sozinha)</p>
      </div>

      {brCodeBase64 && (
        <div className="rounded-cardLg border border-[var(--color-border)] bg-white p-6 text-center">
          { }
          <img src={brCodeBase64} alt="QR Code PIX" className="mx-auto max-w-[280px]" />
        </div>
      )}

      <div className="rounded-cardLg border border-[var(--color-border)] bg-[var(--color-bg2)] p-4">
        <p className="text-xs text-text-muted mb-2">Ou copie o código PIX (copia-e-cola):</p>
        <div className="flex gap-2">
          <input
            readOnly
            value={brCode}
            className="flex-1 bg-[var(--material-control)] border border-[var(--color-border)] rounded-input px-3 py-2 text-xs font-mono text-text-primary outline-none"
          />
          <button
            onClick={copyBrCode}
            className="px-4 py-2 bg-brand-primary text-on-primary rounded-input text-sm font-semibold font-syne hover:opacity-90 transition-opacity"
          >
            {copied ? "Copiado!" : "Copiar"}
          </button>
        </div>
      </div>

      <div className="text-xs text-text-muted text-center space-y-1">
        <p>1. Abra o app do seu banco</p>
        <p>2. Escolha pagar via PIX → ler QR ou usar PIX copia-e-cola</p>
        <p>3. Confirme o pagamento</p>
        <p className="mt-2 text-[10px]">A cobrança expira em 3 dias.</p>
      </div>
    </div>
  );
}
