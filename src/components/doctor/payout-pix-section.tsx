"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, Repeat2, ShieldCheck, Wallet } from "lucide-react";
import { savePayoutPixKey, type PixKeyType } from "@/app/(doctor)/preferencias/_payout-actions";
import { DEFAULT_PAYOUT_MINIMUM_CENTS, normalizePayoutMinimumCents } from "@/lib/payouts/settings";

interface Props {
  initialKey: string | null;
  initialType: PixKeyType | null;
  initialAutoEnabled?: boolean | null;
  initialMinimumCents?: number | null;
}

const TYPE_LABELS: Record<PixKeyType, string> = {
  cpf: "CPF",
  cnpj: "CNPJ",
  email: "E-mail",
  phone: "Telefone",
  random: "Chave aleatoria",
};

const MINIMUM_OPTIONS = [
  { label: "R$ 0", value: "0" },
  { label: "R$ 10", value: "10" },
  { label: "R$ 50", value: "50" },
  { label: "R$ 100", value: "100" },
];

function centsToReaisInput(cents: number | null | undefined): string {
  const reais = normalizePayoutMinimumCents(cents) / 100;
  return Number.isInteger(reais) ? String(reais) : reais.toFixed(2).replace(".", ",");
}

export function PayoutPixSection({
  initialKey,
  initialType,
  initialAutoEnabled = true,
  initialMinimumCents = DEFAULT_PAYOUT_MINIMUM_CENTS,
}: Props) {
  const router = useRouter();
  const [pixKey, setPixKey] = useState(initialKey ?? "");
  const [pixType, setPixType] = useState<PixKeyType>(initialType ?? "cpf");
  const [autoEnabled, setAutoEnabled] = useState(Boolean(initialAutoEnabled ?? true));
  const [minimumReais, setMinimumReais] = useState(centsToReaisInput(initialMinimumCents));
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    setPixKey(initialKey ?? "");
    setPixType(initialType ?? "cpf");
    setAutoEnabled(Boolean(initialAutoEnabled ?? true));
    setMinimumReais(centsToReaisInput(initialMinimumCents));
  }, [initialAutoEnabled, initialKey, initialMinimumCents, initialType]);

  const minimumCents = useMemo(() => {
    const parsed = Number(minimumReais.replace(",", "."));
    return Number.isFinite(parsed) ? Math.round(parsed * 100) : Number.NaN;
  }, [minimumReais]);

  function handleSave() {
    setFeedback(null);
    const normalizedKey = pixKey.trim();

    if (!Number.isFinite(minimumCents) || minimumCents < 0) {
      setFeedback({ ok: false, msg: "Informe um minimo valido para o repasse." });
      return;
    }

    if (autoEnabled && !normalizedKey) {
      setFeedback({ ok: false, msg: "Cadastre uma chave PIX para ativar repasse automatico." });
      return;
    }

    startTransition(() => {
      void (async () => {
        const result = await savePayoutPixKey(normalizedKey || null, normalizedKey ? pixType : null, {
          autoEnabled: normalizedKey ? autoEnabled : false,
          minimumCents,
        });
        if (result.ok) {
          if (result.settings) {
            setPixKey(result.settings.pixKey ?? "");
            setPixType(result.settings.pixKeyType ?? "cpf");
            setAutoEnabled(result.settings.autoEnabled);
            setMinimumReais(centsToReaisInput(result.settings.minimumCents));
          }
          setFeedback({
            ok: true,
            msg: normalizedKey && autoEnabled
              ? "Repasse automatico salvo. Ganhos ja usa esta regra."
              : "Configuracao salva. Repasse automatico pausado.",
          });
          router.refresh();
        } else {
          setFeedback({ ok: false, msg: result.error ?? "Erro ao salvar." });
        }
      })();
    });
  }

  return (
    <section className="overflow-hidden rounded-card theme-accent-panel">
      <div className="grid grid-cols-1 gap-0 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="p-5">
          <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
            <div>
              <div className="mb-2 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-widest text-brand-primary">
                <Wallet size={13} />
                Saldo Apexy
              </div>
              <h3 className="font-syne text-xl font-bold text-text-primary">Repasse automatico por PIX</h3>
              <p className="mt-1 max-w-2xl text-sm text-text-muted">
                Os pagamentos dos pacientes entram no saldo interno. A Apexy consolida sua parte e faz o repasse automaticamente no ciclo configurado.
              </p>
            </div>
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-[var(--theme-border-soft)] bg-[var(--material-control)] px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest text-text-muted">
              <ShieldCheck size={12} className="text-brand-primary" />
              Fluxo automatico
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-[180px_minmax(0,1fr)]">
            <div>
              <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-widest text-text-muted">
                Tipo da chave
              </label>
              <select
                value={pixType}
                onChange={(e) => setPixType(e.target.value as PixKeyType)}
                disabled={isPending}
                className="w-full rounded-input border border-[var(--color-border)] bg-background px-3 py-2 text-sm text-text-primary outline-none transition-colors focus:border-[rgb(var(--color-primary-rgb)/0.45)]"
              >
                {(Object.keys(TYPE_LABELS) as PixKeyType[]).map((t) => (
                  <option key={t} value={t}>
                    {TYPE_LABELS[t]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-widest text-text-muted">
                Chave PIX de recebimento
              </label>
              <input
                type="text"
                value={pixKey}
                onChange={(e) => setPixKey(e.target.value)}
                placeholder={
                  pixType === "cpf"
                    ? "000.000.000-00"
                    : pixType === "cnpj"
                    ? "00.000.000/0000-00"
                    : pixType === "email"
                    ? "voce@exemplo.com"
                    : pixType === "phone"
                    ? "+5511999999999"
                    : "uuid 8-4-4-4-12"
                }
                disabled={isPending}
                className="w-full rounded-input border border-[var(--color-border)] bg-background px-3 py-2 text-sm text-text-primary outline-none transition-colors placeholder:text-text-muted/60 focus:border-[rgb(var(--color-primary-rgb)/0.45)]"
              />
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,1fr)_180px]">
            <label className="flex min-h-[76px] cursor-pointer items-center justify-between gap-3 rounded-2xl theme-subpanel p-3 transition-colors hover:border-[rgb(var(--color-primary-rgb)/0.24)]">
              <span>
                <span className="block text-sm font-semibold text-text-primary">Fazer repasse automatico</span>
                <span className="mt-1 block text-xs text-text-muted">
                  A Apexy envia no PIX cadastrado quando o saldo atingir o minimo.
                </span>
              </span>
              <input
                type="checkbox"
                checked={autoEnabled}
                onChange={(e) => setAutoEnabled(e.target.checked)}
                disabled={isPending}
                className="h-5 w-5 rounded border-[var(--color-border)] bg-background text-brand-primary focus:ring-brand-primary"
              />
            </label>

            <div>
              <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-widest text-text-muted">
                Minimo
              </label>
              <div className="flex rounded-input border border-[var(--color-border)] bg-background focus-within:border-[rgb(var(--color-primary-rgb)/0.45)]">
                <span className="grid w-10 place-items-center text-xs font-semibold text-text-muted">R$</span>
                <input
                  type="number"
                  min={0}
                  step="1"
                  value={minimumReais}
                  onChange={(e) => setMinimumReais(e.target.value)}
                  disabled={isPending}
                  className="min-w-0 flex-1 bg-transparent py-2 pr-3 text-sm text-text-primary outline-none"
                />
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {MINIMUM_OPTIONS.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setMinimumReais(option.value)}
                    disabled={isPending}
                    className={`rounded-full border px-2 py-1 text-[10px] font-semibold transition-colors hover:border-[rgb(var(--color-primary-rgb)/0.25)] hover:text-brand-primary ${
                      Number(minimumReais.replace(",", ".")) === Number(option.value)
                        ? "border-[rgb(var(--color-primary-rgb)/0.30)] bg-[rgb(var(--color-primary-rgb)/0.12)] text-brand-primary"
                        : "border-[var(--theme-border-soft)] bg-[var(--theme-subpanel-bg)] text-text-muted"
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {feedback && (
            <p
              className={`mt-4 rounded-input px-3 py-2 text-xs ${
                feedback.ok
                  ? "border border-brand-primary-soft-30 bg-brand-primary-soft-10 text-brand-primary"
                  : "border border-danger/30 bg-danger/10 text-danger"
              }`}
            >
              {feedback.msg}
            </p>
          )}

          <button
            onClick={handleSave}
            disabled={isPending}
            className="mt-4 inline-flex items-center justify-center gap-2 rounded-input bg-brand-primary px-4 py-2.5 text-xs font-bold text-on-primary transition-all hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isPending ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} />}
            {isPending ? "Salvando..." : "Salvar regra de repasse"}
          </button>
        </div>

        <aside className="border-t border-[var(--color-border)] bg-[var(--theme-subpanel-bg)] p-5 lg:border-l lg:border-t-0">
          <div className="mb-3 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-widest text-brand-primary">
            <Repeat2 size={13} />
            Modelo hibrido
          </div>
          <div className="space-y-3">
            {[
              ["1", "Paciente paga dentro da Apexy", "A plataforma separa automaticamente a parte da Apexy e do especialista."],
              ["2", "Saldo fica visivel", "Ganhos ainda nao repassados aparecem na carteira Apexy."],
              ["3", "Repasse no ciclo", "No dia programado, o sistema envia por PIX sem abrir pedido manual."],
            ].map(([step, title, detail]) => (
              <div key={step} className="flex gap-3 rounded-2xl theme-subpanel p-3">
                <span className="grid h-7 w-7 flex-shrink-0 place-items-center rounded-full bg-brand-primary text-[11px] font-bold text-on-primary">
                  {step}
                </span>
                <div>
                  <p className="text-xs font-semibold text-text-primary">{title}</p>
                  <p className="mt-1 text-[11px] leading-relaxed text-text-muted">{detail}</p>
                </div>
              </div>
            ))}
          </div>
        </aside>
      </div>
    </section>
  );
}
