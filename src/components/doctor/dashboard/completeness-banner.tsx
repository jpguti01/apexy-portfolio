'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, Sparkles, X } from 'lucide-react';
import { ApexyIconBadge } from '@/components/brand/apexy-icon-badge';
import type { ComputeLevelResult, CompletionLevel, SerializableCriterion } from '@/lib/rewards/completion-criteria';

interface Props {
  result: ComputeLevelResult;
}

const LEVEL_LABEL: Record<CompletionLevel, string> = {
  bronze: 'Bronze',
  silver: 'Silver',
  gold: 'Gold',
};

const DISMISS_KEY = 'apex-completeness-banner-dismissed-at';
const DISMISS_TTL_HOURS = 24;

function readDismissed(): number {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = window.localStorage.getItem(DISMISS_KEY);
    return raw ? Number(raw) : 0;
  } catch {
    return 0;
  }
}

function writeDismissed(ts: number) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(DISMISS_KEY, String(ts));
  } catch {
    // storage unavailable
  }
}

export function CompletenessBanner({ result }: Props) {
  const [dismissedAt, setDismissedAt] = useState<number>(() => readDismissed());

  const targetLevel: CompletionLevel | null = (['bronze', 'silver', 'gold'] as const).find(
    (lv) => result.byLevel[lv].total > 0 && result.byLevel[lv].passed < result.byLevel[lv].total,
  ) ?? null;

  if (!targetLevel) return null;

  const fresh = Date.now() - dismissedAt < DISMISS_TTL_HOURS * 60 * 60 * 1000;
  if (fresh) return null;

  const { passed, total, missing } = result.byLevel[targetLevel];
  const pct = total > 0 ? Math.round((passed / total) * 100) : 0;
  const topMissing: SerializableCriterion[] = missing.slice(0, 2);

  function handleDismiss() {
    const now = Date.now();
    writeDismissed(now);
    setDismissedAt(now);
  }

  return (
    <section
      className="relative overflow-hidden rounded-card border border-[var(--color-border)] bg-surface p-4"
      aria-label="Complete seu cadastro"
    >
      <span
        aria-hidden
        className="absolute -right-10 -top-10 h-28 w-28 rounded-full bg-[rgb(var(--color-primary-rgb)/0.12)] blur-2xl"
      />
      <button
        type="button"
        onClick={handleDismiss}
        aria-label="Dispensar por 24h"
        className="absolute right-3 top-3 z-10 flex h-7 w-7 items-center justify-center rounded-full text-text-muted transition-colors hover:bg-[var(--material-control)] hover:text-text-primary"
      >
        <X size={14} />
      </button>

      <div className="relative flex items-start gap-3 pr-8">
        <ApexyIconBadge icon={Sparkles} tone="lime" size="md" active />
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-syne font-bold uppercase tracking-widest text-brand-primary">
            Perfil {LEVEL_LABEL[targetLevel]}
          </p>
          <h3 className="mt-1 text-base font-bold leading-tight text-text-primary">
            Falta {total - passed} {total - passed === 1 ? 'ajuste' : 'ajustes'} para aparecer melhor
          </h3>
          <div className="mt-3 flex items-center gap-3">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--material-control)]">
              <div
                className="h-full rounded-full bg-brand-primary transition-[width] duration-500 ease-out"
                style={{ width: `${pct}%` }}
              />
            </div>
            <span className="font-mono text-[10px] text-text-muted">{passed}/{total}</span>
          </div>
        </div>
      </div>

      <ul className="relative mt-4 space-y-2">
        {topMissing.map((c) => (
          <li key={c.id}>
            <Link
              href={c.href}
              className="group flex items-center gap-3 rounded-input border border-[var(--color-hairline)] bg-[var(--material-card)] px-3 py-2 transition-colors hover:border-brand-primary-soft-30"
            >
              <CheckCircle2 size={13} className="shrink-0 text-brand-primary" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-medium text-text-primary">{c.label}</p>
                <p className="truncate text-[10px] text-text-muted">{c.hint}</p>
              </div>
              <ArrowRight size={12} className="shrink-0 text-text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-brand-primary" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
