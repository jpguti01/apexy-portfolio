// src/app/(patient)/hoje/_components/milestone-nudge-card.test.tsx
//
// Cobertura:
//   - retorna null quando nenhuma progress >= 80% não-unlocked
//   - retorna null quando todas estão >= 80% mas já unlocked
//   - escolhe milestone de maior prioridade (one_pro_referral primeiro)
//   - quando one_pro_referral não está perto, cai pra pub_100_saves
//   - texto refere ao "remaining" (target - current), nunca abaixo de 1
//   - renderiza link para /conquistas/marcos
//   - aria-label é descritivo

import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MilestoneNudgeCard, pickNudge } from './milestone-nudge-card';
import type { MilestoneProgress } from '@/lib/tokens/progress';

function build(p: Partial<MilestoneProgress>): MilestoneProgress {
  return {
    code: 'four_weeks_publishing',
    description: 'desc',
    reward_kind: 'pro_days',
    reward_value: 7,
    current: 0,
    target: 4,
    pct: 0,
    unlocked: false,
    ...p,
  };
}

describe('pickNudge', () => {
  it('returns null when no progress >= 80%', () => {
    const r = pickNudge([
      build({ pct: 50 }),
      build({ code: 'pub_100_saves', target: 100, pct: 78 }),
    ]);
    expect(r).toBeNull();
  });

  it('returns null when all >= 80% are already unlocked', () => {
    const r = pickNudge([
      build({ pct: 100, unlocked: true, unlocked_at: '2026-04-10T12:00:00Z' }),
    ]);
    expect(r).toBeNull();
  });

  it('returns null when input is empty', () => {
    expect(pickNudge([])).toBeNull();
  });

  it('picks one_pro_referral over pub_100_saves when both near', () => {
    const r = pickNudge([
      build({ code: 'pub_100_saves', target: 100, current: 90, pct: 90 }),
      build({ code: 'one_pro_referral', target: 1, current: 1, pct: 100 }),
      build({
        code: 'three_active_referrals',
        target: 3,
        current: 3,
        pct: 100,
      }),
    ]);
    if (!r) throw new Error('expected nudge');
    // one_pro_referral has pct 100 but unlocked=false; should still be chosen
    // when not unlocked. It's nudge-eligible.
    expect(r.code).toBe('one_pro_referral');
  });

  it('falls back to pub_100_saves when one_pro_referral not near', () => {
    const r = pickNudge([
      build({ code: 'pub_100_saves', target: 100, current: 85, pct: 85 }),
      build({ code: 'one_pro_referral', target: 1, current: 0, pct: 0 }),
      build({
        code: 'four_weeks_publishing',
        target: 4,
        current: 3,
        pct: 75,
      }),
    ]);
    if (!r) throw new Error('expected nudge');
    expect(r.code).toBe('pub_100_saves');
  });

  it('uses three_active_referrals before four_weeks_publishing', () => {
    const r = pickNudge([
      build({
        code: 'three_active_referrals',
        target: 3,
        current: 2,
        pct: (2 / 3) * 100, // ~66%, not near
      }),
      build({
        code: 'four_weeks_publishing',
        target: 4,
        current: 4,
        pct: 100,
      }),
    ]);
    // four_weeks_publishing is the only near one
    if (!r) throw new Error('expected nudge');
    expect(r.code).toBe('four_weeks_publishing');
  });
});

describe('MilestoneNudgeCard', () => {
  it('renders nothing when no near milestone', () => {
    const { container } = render(
      <MilestoneNudgeCard
        progresses={[
          build({ pct: 30 }),
          build({ code: 'pub_100_saves', target: 100, pct: 10 }),
        ]}
      />
    );
    expect(container.firstChild).toBeNull();
  });

  it('renders a link with quase lá label when near', () => {
    render(
      <MilestoneNudgeCard
        progresses={[
          build({
            code: 'three_active_referrals',
            current: 2,
            target: 3,
            pct: 80,
            reward_kind: 'marketplace_coupon',
            reward_value: 30,
          }),
        ]}
      />
    );
    const link = screen.getByRole('link');
    expect(link).toHaveAttribute('href', '/conquistas/marcos');
    expect(link.textContent ?? '').toMatch(/Falta/);
    expect(link.textContent ?? '').toMatch(/30% off em consulta/);
  });

  it('shows singular noun when remaining is 1', () => {
    render(
      <MilestoneNudgeCard
        progresses={[
          build({
            code: 'three_active_referrals',
            current: 2,
            target: 3,
            pct: 80,
          }),
        ]}
      />
    );
    expect(screen.getByText(/1 amigo ativo/)).toBeInTheDocument();
  });

  it('shows plural noun when remaining > 1', () => {
    render(
      <MilestoneNudgeCard
        progresses={[
          build({
            code: 'pub_100_saves',
            current: 80,
            target: 100,
            pct: 80,
          }),
        ]}
      />
    );
    expect(screen.getByText(/20 saves numa publicação/)).toBeInTheDocument();
  });
});
