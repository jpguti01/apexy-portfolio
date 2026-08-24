// src/app/(patient)/conquistas/marcos/_components/milestone-card.test.tsx
//
// Cobertura:
//   - render in_progress (0 < pct < 80) — mostra contador "X / Y"
//   - render near (pct >= 80, !unlocked) — destaque com Sparkles
//   - render unlocked sem expires_at — "Conquistado!"
//   - render unlocked com expires_at e !used_at — countdown "expira em N dias"
//   - render unlocked com expires_at expirado — "Expirado"
//   - render unlocked com used_at — "Recompensa já utilizada"
//   - aria-valuenow reflete pct arredondado

import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MilestoneCard } from './milestone-card';
import type { MilestoneProgress } from '@/lib/tokens/progress';

function build(p: Partial<MilestoneProgress>): MilestoneProgress {
  return {
    code: 'four_weeks_publishing',
    description: '4 semanas seguidas publicando',
    reward_kind: 'pro_days',
    reward_value: 7,
    current: 0,
    target: 4,
    pct: 0,
    unlocked: false,
    ...p,
  };
}

describe('MilestoneCard', () => {
  it('renders in_progress state with X / Y counter', () => {
    render(<MilestoneCard progress={build({ current: 2, pct: 50 })} />);
    expect(screen.getByText('2 / 4')).toBeInTheDocument();
    expect(screen.queryByLabelText('Quase conquistado')).toBeNull();
  });

  it('renders Sparkles when near (pct >= 80) and not unlocked', () => {
    render(<MilestoneCard progress={build({ current: 3, pct: 85 })} />);
    expect(screen.getByLabelText('Quase conquistado')).toBeInTheDocument();
  });

  it('renders "Conquistado!" when unlocked', () => {
    render(
      <MilestoneCard
        progress={build({
          unlocked: true,
          unlocked_at: '2026-04-10T12:00:00Z',
          pct: 100,
        })}
      />
    );
    expect(screen.getByText('Conquistado!')).toBeInTheDocument();
  });

  it('shows countdown when unlocked with expires_at and no used_at', () => {
    const future = new Date(Date.now() + 5.5 * 24 * 60 * 60 * 1000).toISOString();
    render(
      <MilestoneCard
        progress={build({
          code: 'three_active_referrals',
          reward_kind: 'marketplace_coupon',
          reward_value: 30,
          unlocked: true,
          pct: 100,
          unlocked_at: '2026-04-10T12:00:00Z',
          expires_at: future,
        })}
      />
    );
    // 5.5 dias → ceil = 6
    expect(screen.getByText('6')).toBeInTheDocument();
    expect(screen.getByText(/Expira em/)).toBeInTheDocument();
  });

  it('shows "Expirado" when expires_at has passed', () => {
    const past = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    render(
      <MilestoneCard
        progress={build({
          code: 'three_active_referrals',
          reward_kind: 'marketplace_coupon',
          reward_value: 30,
          unlocked: true,
          pct: 100,
          unlocked_at: '2026-04-10T12:00:00Z',
          expires_at: past,
        })}
      />
    );
    expect(screen.getByText('Expirado')).toBeInTheDocument();
  });

  it('shows "Recompensa já utilizada" when used_at present', () => {
    render(
      <MilestoneCard
        progress={build({
          unlocked: true,
          pct: 100,
          unlocked_at: '2026-04-10T12:00:00Z',
          expires_at: '2026-06-10T12:00:00Z',
          used_at: '2026-04-15T12:00:00Z',
        })}
      />
    );
    expect(screen.getByText(/Recompensa já utilizada/)).toBeInTheDocument();
    expect(screen.queryByText(/Expira em/)).toBeNull();
  });

  it('aria-valuenow reflects rounded pct', () => {
    render(<MilestoneCard progress={build({ current: 1, pct: 33.7 })} />);
    const bar = screen.getByRole('progressbar');
    expect(bar).toHaveAttribute('aria-valuenow', '34');
    expect(bar).toHaveAttribute('aria-valuemin', '0');
    expect(bar).toHaveAttribute('aria-valuemax', '100');
  });

  it('formats pro_days reward with singular when value is 1', () => {
    render(
      <MilestoneCard
        progress={build({
          reward_kind: 'pro_days',
          reward_value: 1,
        })}
      />
    );
    expect(screen.getByText(/1 dia Pro grátis/)).toBeInTheDocument();
  });

  it('formats pro_days reward with plural for value > 1', () => {
    render(
      <MilestoneCard progress={build({ reward_kind: 'pro_days', reward_value: 14 })} />
    );
    expect(screen.getByText(/14 dias Pro grátis/)).toBeInTheDocument();
  });

  it('formats marketplace_coupon reward as "% off em consulta"', () => {
    render(
      <MilestoneCard
        progress={build({
          reward_kind: 'marketplace_coupon',
          reward_value: 30,
        })}
      />
    );
    expect(screen.getByText(/30% off em consulta/)).toBeInTheDocument();
  });
});
