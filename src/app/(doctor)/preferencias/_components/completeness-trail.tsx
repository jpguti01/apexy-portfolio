'use client';

import Link from 'next/link';
import { Check, Circle } from 'lucide-react';
import type { ComputeLevelResult, CompletionLevel } from '@/lib/rewards/completion-criteria';

interface Props {
  result: ComputeLevelResult;
  variant?: 'compact' | 'expanded';
}

const LEVEL_LABEL: Record<CompletionLevel, string> = {
  bronze: 'Bronze',
  silver: 'Silver',
  gold: 'Gold',
};

const LEVEL_TINT: Record<CompletionLevel, string> = {
  bronze: 'text-amber-400',
  silver: 'text-zinc-300',
  gold: 'text-yellow-300',
};

export function CompletenessTrail({ result, variant = 'compact' }: Props) {
  if (variant === 'compact') {
    return (
      <div className="flex flex-wrap items-center gap-3 text-[11px] text-text-muted">
        {(['bronze', 'silver', 'gold'] as const).map((lv) => {
          const { passed, total } = result.byLevel[lv];
          const done = passed === total && total > 0;
          return (
            <span key={lv} className={`inline-flex items-center gap-1 ${done ? LEVEL_TINT[lv] : ''}`}>
              <span className="font-syne font-semibold">{LEVEL_LABEL[lv]}</span>
              <span className="font-mono">{passed}/{total}</span>
              {done && <Check size={11} />}
            </span>
          );
        })}
      </div>
    );
  }

  // Expanded
  return (
    <div className="space-y-4">
      {(['bronze', 'silver', 'gold'] as const).map((lv) => {
        const { passed, total, missing } = result.byLevel[lv];
        const done = passed === total && total > 0;
        return (
          <div key={lv}>
            <div className="flex items-center justify-between mb-2">
              <h4 className={`font-syne text-sm font-bold ${done ? LEVEL_TINT[lv] : 'text-text-primary'}`}>
                {LEVEL_LABEL[lv]} {done && '✓'}
              </h4>
              <span className="text-[11px] font-mono text-text-muted">{passed}/{total}</span>
            </div>
            <ul className="space-y-1">
              {missing.length === 0 ? (
                <li className="text-[12px] text-text-muted italic">Tudo pronto neste nível</li>
              ) : (
                missing.map((c) => (
                  <li key={c.id}>
                    <Link
                      href={c.href}
                      className="flex items-start gap-2 text-[12px] text-text-muted hover:text-text-primary py-1 group"
                    >
                      <Circle size={11} className="mt-0.5 shrink-0 text-text-faint group-hover:text-brand-primary" />
                      <span>
                        <span className="text-text-primary">{c.label}</span>
                        <span className="text-text-faint"> — {c.hint}</span>
                      </span>
                    </Link>
                  </li>
                ))
              )}
            </ul>
          </div>
        );
      })}
    </div>
  );
}
