import { afterEach, describe, expect, it } from 'vitest';
import { getPaddlePriceEnvKey, getPaddlePriceId } from '../prices';

describe('Paddle price mapping', () => {
  const originalEnv = process.env.PADDLE_PRICE_PATIENT_PRO_MONTHLY;

  afterEach(() => {
    if (originalEnv === undefined) {
      delete process.env.PADDLE_PRICE_PATIENT_PRO_MONTHLY;
    } else {
      process.env.PADDLE_PRICE_PATIENT_PRO_MONTHLY = originalEnv;
    }
  });

  it('returns the expected env key for a plan', () => {
    expect(getPaddlePriceEnvKey({ audience: 'doctor', tier: 'master', period: 'yearly' }))
      .toBe('PADDLE_PRICE_DOCTOR_MASTER_YEARLY');
  });

  it('reads configured price IDs from env', () => {
    process.env.PADDLE_PRICE_PATIENT_PRO_MONTHLY = 'pri_test_123';

    expect(getPaddlePriceId({ audience: 'patient', tier: 'pro', period: 'monthly' }))
      .toBe('pri_test_123');
  });
});
