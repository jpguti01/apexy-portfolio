"use client";

import {
  BadgeCheck,
  CreditCard,
  FileText,
  LockKeyhole,
  QrCode,
  ShieldCheck,
  Smartphone,
  TimerReset,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

export type PaymentMethod = "pix" | "boleto" | "card";

const CARD_BRANDS = ["Visa", "Mastercard", "Amex", "Elo", "Hipercard", "Discover"];

const METHOD_META: Record<
  PaymentMethod,
  {
    label: string;
    headline: string;
    description: string;
    Icon: LucideIcon;
    helper: string;
  }
> = {
  pix: {
    label: "PIX",
    headline: "Confirmação rápida",
    description: "QR Code e copia-e-cola com ativação automática após confirmação.",
    Icon: QrCode,
    helper: "Ideal para pagamento à vista no Brasil.",
  },
  boleto: {
    label: "Boleto",
    headline: "Linha digitável e PDF",
    description: "Compensação em 1 a 3 dias úteis, com vencimento controlado.",
    Icon: FileText,
    helper: "Bom para quem precisa pagar pelo banco ou financeiro.",
  },
  card: {
    label: "Cartão",
    headline: "Adicionar cartão",
    description: "Checkout seguro com cartão de crédito ou débito pelo Paddle.",
    Icon: CreditCard,
    helper: "A Apexy não salva número, CVV ou dados sensíveis do cartão.",
  },
};

interface PaymentMethodSelectorProps {
  value: PaymentMethod;
  onChange: (method: PaymentMethod) => void;
  supportsBrazilianPayments: boolean;
  disabled?: boolean;
  priceLabel?: string;
}

export function PaymentMethodSelector({
  value,
  onChange,
  supportsBrazilianPayments,
  disabled = false,
  priceLabel,
}: PaymentMethodSelectorProps) {
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        {(Object.keys(METHOD_META) as PaymentMethod[]).map((method) => {
          const meta = METHOD_META[method];
          const Icon = meta.Icon;
          const isDisabled = disabled || (!supportsBrazilianPayments && method !== "card");
          const isActive = value === method;

          return (
            <button
              key={method}
              type="button"
              onClick={() => {
                if (!isDisabled) onChange(method);
              }}
              disabled={isDisabled}
              aria-pressed={isActive}
              className={cn(
                "min-h-[132px] rounded-card border p-3 text-left transition-colors",
                "bg-app-bg3 hover:border-brand-primary-soft-40",
                isActive
                  ? "border-brand-primary bg-brand-primary-soft-10 text-text-primary"
                  : "border-border-strong text-text-muted",
                isDisabled && "cursor-not-allowed opacity-45 hover:border-border-strong",
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={cn(
                    "inline-flex h-8 w-8 items-center justify-center rounded-input border",
                    isActive
                      ? "border-brand-primary-soft-40 bg-brand-primary-soft-10 text-brand-primary"
                      : "border-border-strong bg-background text-text-muted",
                  )}
                >
                  <Icon size={15} />
                </span>
                {isActive && <BadgeCheck size={15} className="text-brand-primary" />}
              </div>
              <p className="mt-3 font-syne text-sm font-bold text-text-primary">{meta.label}</p>
              <p className="mt-1 text-[11px] leading-relaxed">{meta.headline}</p>
              <p className="mt-1 text-[10px] leading-relaxed text-text-muted/80">{meta.description}</p>
              {!supportsBrazilianPayments && method !== "card" && (
                <p className="mt-1 text-[10px] text-text-muted/70">Disponível para cobrança BR.</p>
              )}
              {supportsBrazilianPayments && (
                <p className="mt-1 text-[10px] text-text-muted/70">{meta.helper}</p>
              )}
            </button>
          );
        })}
      </div>

      <div className="rounded-card border border-border-strong bg-app-bg3/60 p-4">
        {value === "card" ? (
          <CardMethodDetails priceLabel={priceLabel} />
        ) : value === "boleto" ? (
          <MethodDetails
            Icon={FileText}
            title="Boleto bancário"
            body="Geramos PDF e linha digitável. O plano é ativado automaticamente assim que o banco compensar o pagamento."
            rows={["Compensação em 1 a 3 dias úteis", "Vencimento exibido antes do pagamento", "Link reutilizável enquanto estiver válido"]}
          />
        ) : (
          <MethodDetails
            Icon={Smartphone}
            title="PIX instantâneo"
            body="Geramos QR Code e código copia-e-cola. A tela acompanha o status e atualiza quando o webhook confirmar."
            rows={["QR Code seguro", "Código copia-e-cola", "Ativação automática após confirmação"]}
          />
        )}
      </div>
    </div>
  );
}

export function CardBrandStrip() {
  return (
    <div className="flex flex-wrap gap-1.5">
      {CARD_BRANDS.map((brand) => (
        <span
          key={brand}
          className="inline-flex h-6 items-center rounded-[6px] border border-border-strong bg-background px-2 font-syne text-[9px] font-bold uppercase tracking-wide text-text-primary"
        >
          {brand}
        </span>
      ))}
    </div>
  );
}

function CardMethodDetails({ priceLabel }: { priceLabel?: string }) {
  return (
    <div className="space-y-3">
      <div className="flex items-start gap-3">
        <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-input border border-brand-primary-soft-40 bg-brand-primary-soft-10 text-brand-primary">
          <CreditCard size={17} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-syne text-sm font-bold text-text-primary">Adicionar cartão com segurança</p>
            {priceLabel && (
              <span className="rounded-full border border-brand-primary-soft-30 bg-brand-primary-soft-10 px-2 py-0.5 text-[10px] font-semibold text-brand-primary">
                {priceLabel}
              </span>
            )}
          </div>
          <p className="mt-1 text-xs leading-relaxed text-text-muted">
            O cartão é digitado no checkout tokenizado do Paddle. A Apexy recebe apenas o status da cobrança e os IDs do provedor.
          </p>
        </div>
      </div>

      <CardBrandStrip />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <TrustPill Icon={LockKeyhole} label="Sem CVV no banco" />
        <TrustPill Icon={ShieldCheck} label="3DS quando exigido" />
        <TrustPill Icon={TimerReset} label="Webhook automático" />
      </div>
    </div>
  );
}

function MethodDetails({
  Icon,
  title,
  body,
  rows,
}: {
  Icon: LucideIcon;
  title: string;
  body: string;
  rows: string[];
}) {
  return (
    <div className="space-y-3">
      <div className="flex items-start gap-3">
        <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-input border border-brand-primary-soft-40 bg-brand-primary-soft-10 text-brand-primary">
          <Icon size={17} />
        </span>
        <div>
          <p className="font-syne text-sm font-bold text-text-primary">{title}</p>
          <p className="mt-1 text-xs leading-relaxed text-text-muted">{body}</p>
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        {rows.map((row) => (
          <TrustPill key={row} Icon={BadgeCheck} label={row} />
        ))}
      </div>
    </div>
  );
}

function TrustPill({ Icon, label }: { Icon: LucideIcon; label: string }) {
  return (
    <span className="inline-flex min-h-8 items-center gap-1.5 rounded-input border border-border-strong bg-background px-2.5 py-1.5 text-[10px] font-medium text-text-muted">
      <Icon size={12} className="shrink-0 text-brand-primary" />
      <span>{label}</span>
    </span>
  );
}
