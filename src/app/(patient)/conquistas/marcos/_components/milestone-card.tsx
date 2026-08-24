// src/app/(patient)/conquistas/marcos/_components/milestone-card.tsx
//
// Card de milestone — render server-side. Mostra:
//   - icon (Trophy / CheckCircle2)
//   - description do milestone
//   - reward formatado em PT-BR
//   - barra de progresso
//   - contador X/Y ou "Conquistado!"
//   - countdown de expiração quando aplicável (claim com expires_at e !used_at)
//
// Variações visuais:
//   - locked + 0%       → tile cinza claro
//   - locked + > 0% < 80% → barra brand teal
//   - locked + ≥ 80%    → destaque (barra mais grossa + sparkle)
//   - unlocked + !used_at → barra cheia + reward badge ativo
//   - unlocked + used_at  → barra cheia + estado "usado" muted
//
// Acessibilidade: <article role="group" aria-label> com a barra de progresso
// como <progress> nativo + valor numérico em <span tabular-nums>.

import { Trophy, CheckCircle2, Sparkles, Clock } from 'lucide-react';
import type { MilestoneProgress } from '@/lib/tokens/progress';

interface Props {
  progress: MilestoneProgress;
}

const REWARD_KIND_LABEL: Record<MilestoneProgress['reward_kind'], (n: number) => string> = {
  pro_days: (n: number) => `${n} ${n === 1 ? 'dia' : 'dias'} Pro grátis`,
  marketplace_coupon: (n: number) => `${n}% off em consulta`,
};

function formatRewardLabel(p: MilestoneProgress): string {
  return REWARD_KIND_LABEL[p.reward_kind](p.reward_value);
}

function daysUntil(iso: string): number {
  const target = new Date(iso).getTime();
  const now = Date.now();
  const diff = target - now;
  if (diff <= 0) return 0;
  return Math.ceil(diff / (24 * 60 * 60 * 1000));
}

function counterLabel(p: MilestoneProgress): string {
  if (p.unlocked) return 'Conquistado!';
  return `${p.current} / ${p.target}`;
}

export function MilestoneCard({ progress }: Props) {
  const { unlocked, pct, expires_at, used_at } = progress;
  const isNear = !unlocked && pct >= 80;
  const Icon = unlocked ? CheckCircle2 : Trophy;

  const showCountdown = unlocked && !!expires_at && !used_at;
  const remainingDays = showCountdown && expires_at ? daysUntil(expires_at) : 0;
  const expired = showCountdown && remainingDays === 0;

  return (
    <article
      aria-label={`Marco: ${progress.description}`}
      className="apex-card p-4 flex flex-col gap-3"
    >
      <div className="flex items-start gap-3">
        <div
          className="apex-icon-tile flex-shrink-0"
          aria-hidden="true"
          data-state={unlocked ? 'unlocked' : isNear ? 'near' : 'locked'}
        >
          <Icon
            size={20}
            className={
              unlocked
                ? 'text-brand-teal'
                : isNear
                ? 'text-brand-primary'
                : 'text-text-muted'
            }
          />
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-syne text-sm font-bold text-text-primary leading-snug">
            {progress.description}
          </p>
          <p className="text-xs text-text-muted mt-0.5">
            Recompensa: {formatRewardLabel(progress)}
          </p>
        </div>
        {isNear && (
          <Sparkles
            size={18}
            className="text-brand-primary flex-shrink-0"
            aria-label="Quase conquistado"
          />
        )}
      </div>

      <div>
        <div
          className="h-2 rounded-full overflow-hidden bg-[var(--material-control)] border border-[var(--color-border)]"
          role="progressbar"
          aria-label={`Progresso: ${counterLabel(progress)}`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(pct)}
        >
          <div
            className={
              unlocked
                ? 'h-full bg-brand-teal'
                : isNear
                ? 'h-full bg-brand-primary'
                : 'h-full bg-brand-primary/70'
            }
            style={{ width: `${pct}%` }}
          />
        </div>
        <div className="flex items-center justify-between mt-1.5">
          <span className="text-[11px] uppercase tracking-wider text-text-muted font-syne font-bold">
            Progresso
          </span>
          <span className="text-xs tabular-nums font-semibold text-text-primary">
            {counterLabel(progress)}
          </span>
        </div>
      </div>

      {showCountdown && !used_at && (
        <div
          className={
            expired
              ? 'flex items-center gap-1.5 text-xs text-text-muted'
              : 'flex items-center gap-1.5 text-xs text-brand-primary'
          }
        >
          <Clock size={13} aria-hidden="true" />
          {expired ? (
            <span>Expirado</span>
          ) : (
            <span>
              Expira em{' '}
              <span className="tabular-nums font-semibold">{remainingDays}</span>{' '}
              {remainingDays === 1 ? 'dia' : 'dias'}
            </span>
          )}
        </div>
      )}

      {unlocked && used_at && (
        <p className="text-xs text-text-muted">
          Recompensa já utilizada
          <span className="sr-only"> em {used_at}</span>.
        </p>
      )}
    </article>
  );
}
