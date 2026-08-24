import { describe, it, expect } from 'vitest';
import { validateMetadata } from '../ai-generator';

const sample = {
  slug: 'supino-reto-barra',
  muscle_group: 'peito',
  primary_muscles: ['peitoral maior'],
  secondary_muscles: ['triceps', 'deltoide anterior'],
  movement_pattern: 'push_horizontal',
  mechanic: 'compound',
  force_type: 'push',
  plane_of_motion: 'sagittal',
  unilateral: false,
  difficulty: 'intermediario',
  execution_steps: ['Deite no banco', 'Pegue a barra', 'Desça controlado', 'Empurre'],
  common_mistakes: ['Cotovelos abertos', 'Arco lombar'],
  breathing_pattern: 'Inspira na descida, expira na subida',
  tempo_default: '2010',
  rpe_range: '7-9',
  contraindications: ['lesão ombro'],
  equipment: 'barra',
  default_sets: 4,
  default_reps: '8-12',
  default_rest_seconds: 90,
  notes: null,
  search_aliases: ['bench press', 'supino com barra', 'peito barra'],
  tags: ['forca', 'hipertrofia', 'compound'],
  suggested_tier: 'free',
};

describe('validateMetadata', () => {
  it('accepts well-formed metadata', () => {
    const result = validateMetadata(sample, 'Supino reto com barra');
    expect(result.slug).toBe('supino-reto-barra');
    expect(result.muscle_group).toBe('peito');
    expect(result.execution_steps).toHaveLength(4);
  });

  it('rejects invalid muscle_group', () => {
    expect(() => validateMetadata({ ...sample, muscle_group: 'invalido' }, 'X')).toThrow();
  });

  it('rejects invalid movement_pattern', () => {
    expect(() => validateMetadata({ ...sample, movement_pattern: 'flying' }, 'X')).toThrow();
  });

  it('rejects empty primary_muscles', () => {
    expect(() => validateMetadata({ ...sample, primary_muscles: [] }, 'X')).toThrow();
  });

  it('rejects execution_steps < 3', () => {
    expect(() => validateMetadata({ ...sample, execution_steps: ['só um'] }, 'X')).toThrow();
  });

  it('clamps default_sets to valid range', () => {
    const result = validateMetadata({ ...sample, default_sets: 99 }, 'X');
    expect(result.default_sets).toBeLessThanOrEqual(8);
  });

  it('clamps default_rest_seconds to valid range', () => {
    const result = validateMetadata({ ...sample, default_rest_seconds: 5 }, 'X');
    expect(result.default_rest_seconds).toBeGreaterThanOrEqual(15);
  });

  it('uses fallback name slugification when slug missing', () => {
    const noSlug = { ...sample } as Record<string, unknown>;
    delete noSlug.slug;
    const result = validateMetadata(noSlug, 'Agachamento Búlgaro');
    expect(result.slug).toBe('agachamento-bulgaro');
  });

  it('truncates execution_steps to max 8', () => {
    const tooMany = { ...sample, execution_steps: Array(20).fill('passo') };
    const result = validateMetadata(tooMany, 'X');
    expect(result.execution_steps).toHaveLength(8);
  });

  it('defaults tempo_default when missing', () => {
    const noTempo = { ...sample } as Record<string, unknown>;
    delete noTempo.tempo_default;
    const result = validateMetadata(noTempo, 'X');
    expect(result.tempo_default).toBe('2010');
  });
});
