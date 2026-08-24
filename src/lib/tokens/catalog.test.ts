// src/lib/tokens/catalog.test.ts
import { describe, it, expect } from 'vitest';
import { TOKEN_ACTIONS, TOKEN_COSTS, MILESTONES, MONTHLY_EARN_CAP } from './catalog';

describe('TOKEN_ACTIONS', () => {
  it('has expected actions with correct deltas', () => {
    expect(TOKEN_ACTIONS.checkin.delta).toBe(1);
    expect(TOKEN_ACTIONS.comment.delta).toBe(1);
    expect(TOKEN_ACTIONS.publish_recipe.delta).toBe(5);
    expect(TOKEN_ACTIONS.publish_workout.delta).toBe(5);
    expect(TOKEN_ACTIONS.share_conquest_clicked.delta).toBe(3);
    expect(TOKEN_ACTIONS.share_publication_clicked.delta).toBe(3);
    expect(TOKEN_ACTIONS.publication_saves_10x.delta).toBe(10);
    expect(TOKEN_ACTIONS.welcome_bonus.delta).toBe(10);
  });

  it('caps are coherent', () => {
    expect(TOKEN_ACTIONS.checkin.daily_cap).toBe(1);
    expect(TOKEN_ACTIONS.comment.daily_cap).toBe(3);
    expect(TOKEN_ACTIONS.meal_done.daily_cap).toBe(2);
    expect(TOKEN_ACTIONS.publish_recipe.weekly_cap).toBe(2);
    expect(TOKEN_ACTIONS.publish_workout.weekly_cap).toBe(2);
    expect(TOKEN_ACTIONS.share_publication_clicked.weekly_cap_per_entity).toBe(2);
  });
});

describe('TOKEN_COSTS', () => {
  it('matches spec', () => {
    expect(TOKEN_COSTS.nutri_msg).toBe(1);
    expect(TOKEN_COSTS.photo_meal).toBe(3);
    expect(TOKEN_COSTS.plan_regen).toBe(5);
  });
});

describe('MILESTONES', () => {
  it('has 4 milestones with correct rewards', () => {
    expect(MILESTONES.four_weeks_publishing.reward_kind).toBe('pro_days');
    expect(MILESTONES.four_weeks_publishing.reward_value).toBe(7);
    expect(MILESTONES.pub_100_saves.reward_value).toBe(14);
    expect(MILESTONES.three_active_referrals.reward_kind).toBe('marketplace_coupon');
    expect(MILESTONES.three_active_referrals.expires_in_days).toBe(60);
    expect(MILESTONES.one_pro_referral.reward_value).toBe(30);
  });
});

describe('MONTHLY_EARN_CAP', () => {
  it('is 200', () => {
    expect(MONTHLY_EARN_CAP).toBe(200);
  });
});
