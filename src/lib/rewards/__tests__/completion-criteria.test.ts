import { describe, it, expect } from 'vitest';
import {
  CRITERIA,
  computeLevel,
  type CompletenessInput,
} from '@/lib/rewards/completion-criteria';

const empty: CompletenessInput = {
  photo_url: null,
  cover_image_url: null,
  bio: null,
  formation: null,
  tagline: null,
  years_experience: null,
  tag_count: 0,
  public_slug: null,
  is_listed_in_marketplace: false,
  price_primeira_consulta: null,
  payout_pix_key: null,
  review_count: 0,
  public_bookings: 0,
};

describe('completion-criteria', () => {
  it('CRITERIA contém critérios para todos os níveis', () => {
    const levels = new Set(CRITERIA.map((c) => c.level));
    expect(levels.has('bronze')).toBe(true);
    expect(levels.has('silver')).toBe(true);
    expect(levels.has('gold')).toBe(true);
  });

  it('cada critério tem id único', () => {
    const ids = CRITERIA.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('input vazio: 0 passados em cada nível, current=null, next=bronze', () => {
    const r = computeLevel(empty);
    expect(r.byLevel.bronze.passed).toBe(0);
    expect(r.byLevel.silver.passed).toBe(0);
    expect(r.byLevel.gold.passed).toBe(0);
    expect(r.current).toBeNull();
    expect(r.next).toBe('bronze');
  });

  it('Bronze completo: current=bronze, next=silver', () => {
    const r = computeLevel({
      ...empty,
      photo_url: 'x',
      bio: 'a'.repeat(100),
      tagline: 'curto',
      price_primeira_consulta: 200,
    });
    expect(r.current).toBe('bronze');
    expect(r.next).toBe('silver');
    expect(r.byLevel.bronze.passed).toBe(r.byLevel.bronze.total);
  });

  it('Silver completo (Bronze+Silver): current=silver, next=gold', () => {
    const r = computeLevel({
      ...empty,
      photo_url: 'x',
      bio: 'a'.repeat(100),
      tagline: 'curto',
      price_primeira_consulta: 200,
      cover_image_url: 'x',
      formation: 'a'.repeat(250),
      tag_count: 3,
      instagram_handle: 'mariana',
      years_experience: 2,
    });
    expect(r.current).toBe('silver');
    expect(r.next).toBe('gold');
  });

  it('Gold completo: current=gold, next=null', () => {
    const r = computeLevel({
      ...empty,
      photo_url: 'x',
      bio: 'a'.repeat(100),
      tagline: 'curto',
      price_primeira_consulta: 200,
      cover_image_url: 'x',
      formation: 'a'.repeat(250),
      tag_count: 3,
      instagram_handle: 'mariana',
      years_experience: 2,
      is_listed_in_marketplace: true,
      public_slug: 'mariana-silva',
      payout_pix_key: '12345678901',
      review_count: 5,
      public_bookings: 3,
    });
    expect(r.current).toBe('gold');
    expect(r.next).toBeNull();
  });

  it('byLevel.missing lista critérios faltantes ordenados', () => {
    const r = computeLevel(empty);
    expect(r.byLevel.bronze.missing.length).toBeGreaterThan(0);
    expect(r.byLevel.bronze.missing[0]).toHaveProperty('id');
    expect(r.byLevel.bronze.missing[0]).toHaveProperty('label');
    expect(r.byLevel.bronze.missing[0]).toHaveProperty('href');
  });
});
