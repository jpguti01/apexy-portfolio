// src/lib/trust/transitions.ts
import type { Tier, TransitionResult } from './types';

export const RANK: Record<Tier, number> = { unranked: 0, bronze: 1, silver: 2, gold: 3 };
const GOLD_DOWNGRADE_STREAK_THRESHOLD = 3;

type Args = {
  currentTier: Tier;
  candidateTier: Tier;
  currentFailStreak: number;
};

export function applyTransition({
  currentTier,
  candidateTier,
  currentFailStreak,
}: Args): TransitionResult {
  // Upgrade always
  if (RANK[candidateTier] > RANK[currentTier]) {
    return {
      newTier: candidateTier,
      changed: true,
      newFailStreak: 0,
      reason: 'auto:upgrade',
    };
  }

  // Bronze, Silver, Unranked never downgrade
  if (currentTier === 'bronze' || currentTier === 'silver' || currentTier === 'unranked') {
    return {
      newTier: currentTier,
      changed: false,
      newFailStreak: 0,
      reason: 'auto:stable',
    };
  }

  // currentTier === 'gold'
  if (RANK[candidateTier] >= RANK.gold) {
    // candidate ainda é gold (estável)
    return {
      newTier: 'gold',
      changed: false,
      newFailStreak: 0,
      reason: 'auto:stable',
    };
  }

  // Gold candidate < gold — streak logic
  const newStreak = currentFailStreak + 1;
  if (newStreak >= GOLD_DOWNGRADE_STREAK_THRESHOLD) {
    // Desce SEMPRE para silver (escada — nunca pula 2)
    return {
      newTier: 'silver',
      changed: true,
      newFailStreak: 0,
      reason: 'auto:downgrade',
    };
  }

  return {
    newTier: 'gold',
    changed: false,
    newFailStreak: newStreak,
    reason: 'auto:streak-incremented',
  };
}
