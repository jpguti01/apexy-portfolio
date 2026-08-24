import Link from "next/link";
import type { MouseEvent } from "react";
import { ApexClinicoIcon } from "@/components/icons/apex-clinico-icon";

export type AskApexEntityRef = { type: 'patient' | 'lead' | 'payment'; id: string };
export type AskApexMode = 'patient' | 'lead' | 'cfo' | 'autofill';

interface Props {
  entityRef?: AskApexEntityRef;
  /** Pré-seleciona modo no Apex (autofill / patient / lead / cfo). */
  mode?: AskApexMode;
  variant?: 'icon' | 'sm' | 'md';
  className?: string;
  label?: string;
  onClick?: (e: MouseEvent<HTMLAnchorElement>) => void;
}

function buildHref(entityRef?: AskApexEntityRef, mode?: AskApexMode): string {
  const params: string[] = [];
  if (entityRef) params.push(`entity_ref=${entityRef.type}:${entityRef.id}`);
  if (mode) params.push(`apex_mode=${mode}`);
  return params.length > 0 ? `/apex?${params.join("&")}` : "/apex";
}

export function AskApexButton({ entityRef, mode, variant = 'sm', className, label, onClick }: Props) {
  const href = buildHref(entityRef, mode);
  const finalLabel = label ?? (entityRef ? "Pergunta ao Apex" : mode === 'autofill' ? "Apex Autofill" : "Apex");

  if (variant === 'icon') {
    return (
      <Link
        href={href}
        title={finalLabel}
        onClick={onClick}
        className={className ?? "inline-flex items-center justify-center w-7 h-7 rounded-input bg-[var(--material-control)] border border-[var(--color-border)] text-text-primary hover:border-[var(--color-border-mid)] transition-colors flex-shrink-0"}
      >
        <ApexClinicoIcon size={13} />
      </Link>
    );
  }

  const sizeClasses = variant === 'md'
    ? "px-3 py-2 text-sm gap-2"
    : "px-3 py-1.5 text-xs gap-1.5";

  return (
    <Link
      href={href}
      onClick={onClick}
      className={className ?? `inline-flex items-center ${sizeClasses} bg-[var(--material-control)] border border-[var(--color-border)] text-text-primary font-medium rounded-input hover:border-[var(--color-border-mid)] transition-colors`}
    >
      <ApexClinicoIcon size={variant === 'md' ? 14 : 12} />
      {finalLabel}
    </Link>
  );
}
