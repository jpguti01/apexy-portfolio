"use client";

import { CheckCircle2, Circle, ShieldCheck } from "lucide-react";
import {
  evaluatePasswordStrength,
  PASSWORD_MIN_LENGTH,
  type PasswordRequirementId,
  type PasswordStrengthLevel,
} from "@/lib/security/password-strength";
import { cn } from "@/lib/utils";

type PasswordStrengthCopy = {
  title: string;
  levelLabel: string;
  breachNote: string;
  levels: Record<PasswordStrengthLevel, string>;
  requirements: Record<PasswordRequirementId, string>;
  confirm: {
    empty: string;
    match: string;
    mismatch: string;
  };
};

const DEFAULT_COPY: PasswordStrengthCopy = {
  title: "Forca da senha",
  levelLabel: "Nivel",
  breachNote: "No envio, tambem checamos se a senha apareceu em vazamentos conhecidos.",
  levels: {
    empty: "Comece a digitar",
    very_weak: "Muito fraca",
    weak: "Fraca",
    fair: "Media",
    good: "Boa",
    strong: "Forte",
    excellent: "Excelente",
  },
  requirements: {
    min_length: `No minimo ${PASSWORD_MIN_LENGTH} caracteres`,
    lowercase: "Letra minuscula",
    uppercase: "Letra maiuscula",
    number: "Numero",
    symbol: "Simbolo ou caractere especial",
    uncommon: "Sem sequencias obvias ou repeticoes",
  },
  confirm: {
    empty: "Confirme a senha",
    match: "Senhas conferem",
    mismatch: "Senhas nao conferem",
  },
};

const LEVEL_STYLES: Record<PasswordStrengthLevel, { bar: string; text: string }> = {
  empty: { bar: "bg-white/10", text: "text-text-muted" },
  very_weak: { bar: "bg-red-500", text: "text-red-300" },
  weak: { bar: "bg-orange-500", text: "text-orange-300" },
  fair: { bar: "bg-amber-400", text: "text-amber-200" },
  good: { bar: "bg-lime-300", text: "text-lime-200" },
  strong: { bar: "bg-brand-primary", text: "text-brand-primary" },
  excellent: { bar: "bg-emerald-300", text: "text-emerald-200" },
};

type PasswordStrengthMeterProps = {
  id?: string;
  password: string;
  confirmPassword?: string;
  copy?: Partial<PasswordStrengthCopy> & {
    levels?: Partial<Record<PasswordStrengthLevel, string>>;
    requirements?: Partial<Record<PasswordRequirementId, string>>;
  confirm?: Partial<PasswordStrengthCopy["confirm"]>;
  };
  className?: string;
};

function mergeCopy(copy?: PasswordStrengthMeterProps["copy"]): PasswordStrengthCopy {
  return {
    ...DEFAULT_COPY,
    ...copy,
    levels: { ...DEFAULT_COPY.levels, ...copy?.levels },
    requirements: { ...DEFAULT_COPY.requirements, ...copy?.requirements },
    confirm: { ...DEFAULT_COPY.confirm, ...copy?.confirm },
  };
}

export function PasswordStrengthMeter({
  id,
  password,
  confirmPassword,
  copy,
  className,
}: PasswordStrengthMeterProps) {
  const labels = mergeCopy(copy);
  const strength = evaluatePasswordStrength(password);
  const style = LEVEL_STYLES[strength.level];
  const activeSegments = strength.score;
  const hasConfirm = typeof confirmPassword === "string";
  const confirmState = !hasConfirm || !password || !confirmPassword
    ? "empty"
    : password === confirmPassword
      ? "match"
      : "mismatch";

  return (
    <section
      id={id}
      className={cn(
        "rounded-[var(--radius-card)] border border-white/10 bg-white/[0.025] p-3.5",
        className,
      )}
      aria-live="polite"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ShieldCheck size={16} className="text-brand-primary" aria-hidden="true" />
          <p className="font-syne text-[10px] font-semibold uppercase tracking-[0.16em] text-text-muted">
            {labels.title}
          </p>
        </div>
        <p className={cn("text-xs font-semibold", style.text)}>
          {labels.levelLabel}: {labels.levels[strength.level]}
        </p>
      </div>

      <div
        className="mt-3 grid grid-cols-5 gap-1"
        role="progressbar"
        aria-label={labels.title}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={strength.percent}
      >
        {Array.from({ length: 5 }, (_, index) => (
          <span
            key={index}
            className={cn(
              "h-1.5 rounded-full transition-colors",
              index < activeSegments ? style.bar : "bg-white/10",
            )}
          />
        ))}
      </div>

      <ul className="mt-3 grid gap-2 sm:grid-cols-2">
        {strength.requirements.map((requirement) => {
          const Icon = requirement.met ? CheckCircle2 : Circle;
          return (
            <li
              key={requirement.id}
              className={cn(
                "flex min-w-0 items-center gap-2 text-xs",
                requirement.met ? "text-text-primary" : "text-text-muted",
              )}
            >
              <Icon
                size={14}
                className={requirement.met ? "shrink-0 text-brand-primary" : "shrink-0 text-text-muted"}
                aria-hidden="true"
              />
              <span>{labels.requirements[requirement.id]}</span>
            </li>
          );
        })}
      </ul>

      {hasConfirm && labels.confirm && (
        <p
          className={cn(
            "mt-3 text-xs font-medium",
            confirmState === "match"
              ? "text-brand-primary"
              : confirmState === "mismatch"
                ? "text-red-300"
                : "text-text-muted",
          )}
        >
          {labels.confirm[confirmState]}
        </p>
      )}

      <p className="mt-2 text-[11px] leading-relaxed text-text-muted">
        {labels.breachNote}
      </p>
    </section>
  );
}

export type { PasswordStrengthCopy };
