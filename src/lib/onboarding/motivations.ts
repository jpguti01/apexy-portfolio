import type { Sex } from '@/components/onboarding/sex-screen';

export const MOTIVATIONS = [
  { slug: 'fat_loss' },
  { slug: 'muscle_gain' },
  { slug: 'maintain_weight' },
  { slug: 'reduce_stress' },
  { slug: 'better_sleep' },
  { slug: 'sports_performance' },
  { slug: 'injury_recovery' },
  { slug: 'adopt_healthy_diet' },
  { slug: 'womens_health', requiresSex: 'F' as const },
  { slug: 'mental_health' },
] as const;

export type MotivationSlug = typeof MOTIVATIONS[number]['slug'];

export const MAX_MOTIVATIONS = 3;

export const VALID_MOTIVATION_SLUGS: ReadonlySet<MotivationSlug> = new Set(
  MOTIVATIONS.map((m) => m.slug)
);

export function isMotivationSlug(value: unknown): value is MotivationSlug {
  return typeof value === 'string' && VALID_MOTIVATION_SLUGS.has(value as MotivationSlug);
}

export function filterMotivationsForSex(sex: Sex | null) {
  return MOTIVATIONS.filter((m) => !('requiresSex' in m) || m.requiresSex === sex);
}
